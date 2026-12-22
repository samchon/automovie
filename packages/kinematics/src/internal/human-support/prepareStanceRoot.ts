import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IBearing } from "./IBearing";
import type { IPostureKey } from "./IPostureKey";
import type { IStanceKnot } from "./IStanceKnot";
import type { IStanceLive } from "./IStanceLive";
import type { IStancePlaces } from "./IStancePlaces";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportWindows } from "./ISupportWindows";
import { fitStanceRoot } from "./fitStanceRoot";
import { massCentre } from "./massCentre";
import { nearestSupport } from "./nearestSupport";
import { prepareStancePath } from "./prepareStancePath";
import { prepareTrunkWay } from "./prepareTrunkWay";

type Posed = Pick<IStanceLive, "second" | "left" | "posture" | "bones">;

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** The way of the hips over one time without a bearing trunk. */
interface IStretch extends IAutoMovieMotionInterval {
  path: ReturnType<typeof prepareStancePath>;
}

/**
 * Lead the root of a supported body.
 *
 * Where a seat, a back, a chest or a knee bears, the root is anchored there.
 * Elsewhere every posture and every change of support is a station: the closest fit
 * of the posture to its places, moved level until the mass centre lies between the
 * midlines of what bears on both sides of it, so over the middle of a single foot. Between the stations the mass centre goes as a linear
 * pendulum (Englsberger, Ott, Albu-Schaeffer 2015), and in a flight it falls freely.
 *
 * @param props.keys The completed postures, ordered by time.
 * @param props.opened Whether a declared posture replaces the entered one at the start.
 * @param props.loose Whether the body may lose its balance at a second.
 */
export function prepareStanceRoot(props: {
  input: ISupportInput;
  windows: ISupportWindows;
  places: IStancePlaces;
  keys: readonly IPostureKey[];
  opened: boolean;
  loose: (second: number) => boolean;
  pose: (second: number, left: boolean) => Posed;
}): IAutoMovieResult<{
  knots: readonly number[];
  read: (posed: Posed) => { position: IAutoMovieVector3; velocity: IAutoMovieVector3 | null };
}, IAutoMovieCompilerFinding, null> {
  const { input, windows: { bearings, flights, boundaries }, places, keys, opened, loose, pose } = props;
  const { rig, root, end, row: { performer, interval: { start } } } = input;
  const { feet, levels, hands, trunk } = places;
  const way: ReturnType<typeof prepareTrunkWay> = prepareTrunkWay([...trunk.values()]);
  const seconds: readonly number[] = [...new Set([...keys.map(({ second }: IPostureKey): number => second), ...boundaries])]
    .sort((a: number, b: number): number => a - b);

  /** The midlines of what bears on both sides of a second, or of all that bears there. */
  function outline(held: readonly IBearing[], posed: Posed): IAutoMovieVector3[] {
    const { second } = posed;
    const through: readonly IBearing[] = held.filter((item: IBearing): boolean =>
      (item.start < second || second === start) && (second < item.end || second === end));
    return (through.length ? through : held).flatMap((item: IBearing): IAutoMovieVector3[] => {
      if (levels.has(item)) return feet!.midline(item, posed);
      const face = hands.get(item)?.face;
      if (!face) return [];
      // A hand on a wall carries nothing, one that grips does.
      const normal: IAutoMovieVector3 = Q.rotateVector(face.rotation, UP);
      return item.grip || normal.y > Math.hypot(normal.x, normal.z) ? [face.position] : [];
    });
  }

  /** Where the root belongs at a second, `null` in the air. */
  function settle(posed: Posed): IAutoMovieResult<IAutoMovieVector3 | null, IAutoMovieCompilerFinding, null> {
    const { second, left, posture, bones } = posed;
    if (way.spans.some((span: IAutoMovieMotionInterval): boolean => left ? span.end === second : span.start === second))
      return { success: true, value: way.read(posed) };
    if (second === start && !opened) return { success: true, value: root.position };
    const held: readonly IBearing[] = bearings.filter((item: IBearing): boolean => item.start <= second && second <= item.end);
    let position: IAutoMovieVector3 | undefined = fitStanceRoot(places, held, posed);
    if (!position) return { success: true, value: null };
    const lift: number = keys.find((key: IPostureKey): boolean => key.second === second)?.lift ?? 0;
    if (lift) position = { ...position, y: Rigid.preparePoint(root)(input.bones[Index.hips]!.worldPosition).y + lift
      - Q.rotateVector(posture.rotation, bones[Index.hips]!.worldPosition).y };
    if (loose(second)) return { success: true, value: position };
    const mass: ReturnType<typeof massCentre> = massCentre(rig, bones);
    if (!mass) return motionFailure("motion.support", "reference", performer, "a body with measured segment masses",
      "The balance of the body cannot be read.", ["props", "balance"]);
    const centre: IAutoMovieVector3 = V.add(position, Q.rotateVector(posture.rotation, mass.centre));
    const shift: IAutoMovieVector3 = V.subtract(nearestSupport(outline(held, posed), centre), centre);
    return { success: true, value: V.add(position, { ...shift, y: 0 }) };
  }

  function station(
    second: number, left: boolean, stop: boolean,
  ): IAutoMovieResult<IStanceKnot, IAutoMovieCompilerFinding, null> {
    const posed: Posed = pose(second, left);
    const at: ReturnType<typeof settle> = settle(posed);
    if (!at.success) return at;
    const { rotation }: Posed["posture"] = posed.posture;
    const hips: IAutoMovieVector3 = Q.rotateVector(rotation, posed.bones[Index.hips]!.worldPosition);
    const mass: ReturnType<typeof massCentre> = massCentre(rig, posed.bones);
    const centre: IAutoMovieVector3 = mass ? Q.rotateVector(rotation, mass.centre) : hips;
    return { success: true, value: { second, stop, offset: V.subtract(centre, hips),
      centre: at.value ? V.add(at.value, centre) : centre } };
  }

  const stretches: IStretch[] = [];
  const middles: number[] = [];
  const edges: readonly number[] = [start, ...way.spans.flatMap((span: IAutoMovieMotionInterval): number[] => [span.start, span.end]), end];
  for (let k: number = 0; k < edges.length; k += 2) {
    const from: number = edges[k]!, to: number = edges[k + 1]!;
    if (from >= to) continue;
    const knots: IStanceKnot[] = [];
    for (const second of seconds) {
      if (second < from || second > to) continue;
      const stop: boolean = second === from || second === to || keys.find((key: IPostureKey): boolean => key.second === second)?.stop === true;
      const knot: ReturnType<typeof station> = station(second, second === from && k > 0, stop);
      if (!knot.success) return knot;
      knots.push(knot.value);
    }
    const next: IBearing | undefined = seatAt("start", to);
    if (knots.length === 2 && next && seatAt("end", from)) {
      // From one seat to another the pelvis clears both.
      const [a, b]: readonly IStanceKnot[] = knots;
      const middle: number = (from + to) / 2;
      const centre: IAutoMovieVector3 = V.addScaled(V.scale(V.add(a!.centre, b!.centre), 0.5), UP, next.lift ?? Film.FILM_SITE);
      knots.splice(1, 0, { second: middle, stop: false, centre, offset: V.scale(V.add(a!.offset, b!.offset), 0.5) });
      middles.push(middle);
    }
    const faces: readonly number[] = bearings.flatMap((item: IBearing): number[] => {
      const height: number | undefined = levels.get(item)?.position.y ?? hands.get(item)?.face.position.y;
      return height === undefined || item.end < from || item.start > to ? [] : [height];
    });
    const floor: number = faces.length ? Math.min(...faces) : places.floor;
    if (knots.some(({ second, centre }: IStanceKnot): boolean => centre.y <= floor &&
        !flights.some((flight): boolean => flight.start < second && second < flight.end)))
      return motionFailure("motion.support", "service", performer, "a body over its supports",
        "A body that hangs below its hands needs the law of a hang.", ["props", "contacts"]);
    stretches.push({ start: from, end: to, path: prepareStancePath({ knots, flights, floor }) });
  }
  function seatAt(edge: "start" | "end", second: number): IBearing | undefined {
    return bearings.find((item: IBearing): boolean => item.part === "seat" && item[edge] === second);
  }

  function read(posed: Posed): { position: IAutoMovieVector3; velocity: IAutoMovieVector3 | null } {
    const { second, left, posture, bones } = posed;
    const stretch: IStretch | undefined = stretches.find((item: IStretch): boolean =>
      (item.start < second || (item.start === second && (!left || second === start))) &&
      (second < item.end || (second === item.end && (left || second === end))));
    if (!stretch) return { position: way.read(posed), velocity: null };
    const { hips, velocity } = stretch.path(second, left);
    const arm: IAutoMovieVector3 = Q.rotateVector(posture.rotation, bones[Index.hips]!.worldPosition);
    return { position: V.subtract(hips, arm), velocity: V.subtract(velocity, V.cross(posture.spin, arm)) };
  }
  return { success: true, value: { read, knots: [...seconds, ...way.knots, ...middles] } };
}
