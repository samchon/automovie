import { AutoMovieGeometryBoneIndex as Index } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLayer } from "./IHumanLayer";
import { findMoved } from "./findMoved";
import { prepareYield } from "./prepareYield";

/** The bones that carry a gaze. */
const GAZE: ReadonlySet<Bone> = new Set<Bone>(["neck", "head", "leftEye", "rightEye"]);

/** The fingers of each hand. */
const FINGER: RegExp = /^(left|right)(?:Thumb|Index|Middle|Ring|Little)/;

/**
 * Prepare the sum of a performer's layers, null for one without any.
 *
 * A layer that yields dies down before an action moves its part and returns
 * after it, so the sum stays smooth. Its head and eyes also yield to a gaze that
 * an action leads, its fingers to whatever the hand touches, and its weight
 * shifts to every time but a stand on both feet. A shift carries the pelvis
 * along the way between the feet.
 */
export function prepareAdditions(props: prepareAdditions.IProps): prepareAdditions.IOutput | null {
  const { layers, contacts, led } = props;
  if (!layers.length) return null;
  const yielding: readonly IHumanLayer[] = layers.filter((layer) => layer.yields);
  const gates: Map<Bone, ReturnType<typeof prepareYield>> = new Map();
  let pelvis: ReturnType<typeof prepareYield> = prepareYield([]);
  let weight: ReturnType<typeof prepareYield> = pelvis;
  let stands: readonly IStand[] = [];
  if (yielding.length) {
    const start: number = Math.min(...yielding.map((layer) => layer.start));
    const end: number = Math.max(...yielding.map((layer) => layer.end));
    const bones: readonly Bone[] = [...new Set(yielding.flatMap((layer) =>
      layer.at(layer.start).joints.map((joint) => joint.bone)))];
    const moved = findMoved(bones, { start, end }, props.events, props.read);
    for (const [bone, spans] of moved.bones) {
      const hand: string | undefined = FINGER.exec(bone)?.[1];
      gates.set(bone, prepareYield([
        ...spans,
        ...(GAZE.has(bone) ? led : []),
        ...(hand ? contacts.filter(({ part }) => part === `${hand}Hand`) : []),
      ]));
    }
    pelvis = prepareYield(moved.pelvis);
    if (yielding.some((layer) => layer.at(layer.start).load !== undefined)) {
      const lifted: readonly IAutoMovieMotionInterval[] = [...moved.pelvis, ...(["leftFoot", "rightFoot"] as const).flatMap((foot) =>
        gaps(contacts.filter(({ part }) => part === foot), { start, end }))];
      weight = prepareYield(lifted);
      // Neither foot nor the pelvis moves within a stand, so one look gives the way between the feet.
      stands = gaps(lifted, { start, end }).map((span) => {
        const { bones: placed } = props.read({ filmSecond: (span.start + span.end) / 2 })!;
        const [left, right] = (["leftFoot", "rightFoot"] as const).map((foot) => placed![Index[foot]]!.worldPosition);
        return { ...span, x: left!.x - right!.x, z: left!.z - right!.z };
      });
    }
  }

  const times: readonly number[] = [...new Set([
    ...layers.flatMap((layer) => layer.keys),
    ...[...gates.values(), pelvis, weight].flatMap((gate) => gate.times),
  ])].sort((a, b) => a - b);
  function at(second: number): prepareAdditions.ISum {
    const joints: Map<Bone, { flexion: number; abduction: number; twist: number }> = new Map();
    const offset: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
    const stand: IStand | undefined = stands.find(({ start, end }) => second >= start && second <= end);
    for (const layer of layers) {
      if (second < layer.start || second > layer.end) continue;
      const added: IHumanLayer.IAddition = layer.at(second);
      for (const { bone, flexion, abduction, twist } of added.joints) {
        const kept: number = layer.yields ? gates.get(bone)!.at(second) : 1;
        const sum = joints.get(bone) ?? { flexion: 0, abduction: 0, twist: 0 };
        sum.flexion += kept * flexion;
        sum.abduction += kept * abduction;
        sum.twist += kept * twist;
        joints.set(bone, sum);
      }
      const kept: number = layer.yields ? pelvis.at(second) : 1;
      offset.x += kept * added.pelvis.x;
      offset.y += kept * added.pelvis.y;
      offset.z += kept * added.pelvis.z;
      if (added.load !== undefined && stand) {
        // At rest the mass centre stands over the point that parts the way between the feet as they part the weight.
        const shifted: number = weight.at(second) * (added.load - 0.5);
        offset.x += shifted * stand.x;
        offset.z += shifted * stand.z;
      }
    }
    return { joints, pelvis: offset };
  }
  return { times, at };
}

export namespace prepareAdditions {
  export interface IProps {
    /** One performer's layers. */
    readonly layers: readonly IHumanLayer[];

    /** The seconds at which an action or a goal of the performer starts or ends. */
    readonly events: readonly number[];

    /** The performer's own contacts. */
    readonly contacts: readonly Pick<Reader.IContact, "part" | "start" | "end">[];

    /** The spans over which an action leads the gaze. */
    readonly led: readonly IAutoMovieMotionInterval[];

    /** The performer as the actions state them, null where they are absent. */
    read(instant: Reader.IInstant): Reader.ISubject | null;
  }
  export interface IOutput {
    /** The seconds at which a part of the sum starts, turns or ends, in order. */
    readonly times: readonly number[];
    at(second: number): ISum;
  }
  export interface ISum {
    /** Clinical degrees to add. A bone that no layer moves is left out. */
    readonly joints: ReadonlyMap<Bone, { readonly flexion: number; readonly abduction: number; readonly twist: number }>;

    /** Metres in the performer's root frame. */
    readonly pelvis: IAutoMovieVector3;
  }
}

/** A span on both feet, with the horizontal way from the right foot to the left, metres in the root frame. */
interface IStand extends IAutoMovieMotionInterval {
  readonly x: number;
  readonly z: number;
}

/** The parts of a span that none of these cover. */
function gaps(
  covers: readonly IAutoMovieMotionInterval[],
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieMotionInterval[] {
  const open: IAutoMovieMotionInterval[] = [];
  let from: number = start;
  for (const cover of [...covers].sort((a, b) => a.start - b.start)) {
    if (cover.start > from) open.push({ start: from, end: Math.min(cover.start, end) });
    from = Math.max(from, cover.end);
  }
  if (from < end) open.push({ start: from, end });
  return open.filter((span) => span.end > span.start);
}
