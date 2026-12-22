import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { resolveFrame } from "../human-action/resolveFrame";
import type { IGaitKnot } from "../human-gait/IGaitKnot";
import { placeLevel } from "../human-gait/placeLevel";
import { readKnot } from "../human-gait/readKnot";
import { soleHeading } from "../human-gait/soleHeading";
import type { IHumanSelection } from "../human-selection/IHumanSelection";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import { rigSite } from "../performance/retainedRigs";
import type { ITravelRequest } from "./ITravelRequest";
import { readTravelPath } from "./readTravelPath";

type Scene = NonNullable<ITravelRequest["resolved"]>;

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Find the places of what a route names, as they stand when it opens.
 *
 * A performer who walks at that second has a path instead. The others are read
 * where their last completed action has left them.
 *
 * @param props.opens The film second at which the route opens.
 */
export function resolveTravelScene(props: {
  part: ITravelRequest["part"];
  performer: string;
  entry: IAutoMovieRigidTransform;
  opens: number;
  cues: readonly Reader.ICue[];
  call?: IPerformanceCall;
  selection?: IHumanSelection;
}): IAutoMovieResult<Scene, Registry.IRelative<string>, null> {
  const { part: { props: route }, performer, entry, opens, cues, call, selection } = props;
  const { target, via, pass, between, facing, avoid, cadence } = route;
  const facts: IPerformanceCall["facts"] = call?.facts;
  function placeOf(id: string): IAutoMovieRigidTransform | undefined {
    return id === performer ? entry : selection?.entry ? selection.entry(id) : call?.performerEntry?.(id);
  }
  function measureOf(id: string, name: "shoulderHalfWidth" | "upperArmRadius"): number | undefined {
    return facts?.measures.find((item): boolean => item.actor === id && item.name === name)?.value;
  }
  function still(id: string, site?: string): IAutoMovieRigidTransform | undefined {
    return (facts?.stations.find((item): boolean => item.id === id && item.site === site) ??
      facts?.targets?.find((item): boolean => item.id === id && item.site === site))?.frame;
  }
  /** A prop as the last push has left it. */
  function carrier(id: string, site?: string): IAutoMovieRigidTransform | undefined {
    const original: IAutoMovieRigidTransform | undefined = still(id, site);
    let last: number = -Infinity;
    let placed: IAutoMovieRigidTransform | undefined;
    for (const { row, parts } of selection?.previous ?? []) {
      if (row.interval.end > opens || row.interval.end <= last) continue;
      for (const part of parts) {
        if (part.type !== "custodyPush" || part.props.carrier !== id) continue;
        const pose = part.props.path?.at(-1)?.pose;
        last = row.interval.end;
        placed = pose && !("type" in pose) && !part.props.frame ? pose : undefined;
      }
    }
    if (!placed || site === undefined) return placed ?? original;
    const initial: IAutoMovieRigidTransform | undefined = still(id);
    return initial && original ? Rigid.prepareCompose(placed)(Rigid.prepareRelative(initial)(original)) : undefined;
  }
  function siteOf(id: string, site: string): IAutoMovieRigidTransform | undefined {
    const bar: ReturnType<NonNullable<IPerformanceCall["performerBar"]>> = call?.performerBar?.(id);
    const bones: IAutoMovieResolvedBones | undefined = bar?.bones;
    return bar && bones && rigSite(bar.rig, bones, site);
  }
  function frameOf(frame: Context.IData<Target>): IAutoMovieRigidTransform | undefined {
    const found: ReturnType<typeof resolveFrame> = resolveFrame({ id: performer, root: entry, bones: null, frames: [] }, frame,
      (id: string, site?: string): ReturnType<typeof resolveFrame> => {
        const at: IAutoMovieRigidTransform | undefined = carrier(id, site) ?? (site === undefined ? placeOf(id) : undefined);
        return at ? { success: true, value: at }
          : motionFailure("motion.travel", "reference", id, "a placed target", "It has no place when the route opens.");
      });
    return found.success ? found.value : undefined;
  }
  function walks(id: string): IGaitKnot[] {
    return readTravelPath((selection?.previous ?? []).filter(({ row }: IHumanAction): boolean => row.performer === id), opens);
  }

  let place: ITravelRequest.IPlace | undefined;
  let path: readonly IGaitKnot[] | undefined;
  if (!("kind" in target)) place = frameOf(target);
  else if (target.kind === "prop") place = carrier(target.subject, target.point);
  else if (target.kind === "person") {
    const { subject, region } = target;
    const root: IAutoMovieRigidTransform | undefined = placeOf(subject);
    const local: IAutoMovieRigidTransform | undefined = siteOf(subject, region);
    const way: readonly IGaitKnot[] = walks(subject);
    if (way.length) {
      path = way.map((knot: IGaitKnot): IGaitKnot =>
        ({ ...knot, position: placeLevel(knot.position, knot.heading, local?.position ?? ORIGIN).position }));
      const { position, heading } = readKnot(path)(0);
      place = placeLevel(position, heading, ORIGIN);
    } else if (root) place = { rotation: root.rotation, position: local ? Rigid.preparePoint(root)(local.position) : root.position };
  }

  const circles: { at: IAutoMovieVector3; radius: number }[] = [];
  if (avoid?.subjects) {
    const met: string | undefined = "kind" in target && target.kind === "person" ? target.subject : undefined;
    const others: readonly string[] = avoid.subjects === "all"
      ? (selection?.performers ?? []).map(({ id }): string => id) : avoid.subjects;
    for (const id of others) {
      if (id === performer || id === met) continue;
      const way: readonly IGaitKnot[] = walks(id);
      const at: IAutoMovieVector3 | undefined = way.length ? readKnot(way)(0).position : placeOf(id)?.position;
      const half: number | undefined = measureOf(id, "shoulderHalfWidth"), arm: number | undefined = measureOf(id, "upperArmRadius");
      if (!at || half === undefined || arm === undefined)
        return motionFailure("motion.travel", "reference", id, "a placed performer of a measured breadth",
          "The way cannot go round someone without a place or a breadth.", ["props", "avoid", "subjects"]);
      circles.push({ at, radius: half + arm });
    }
  }

  let faced: IGaitKnot[] | undefined;
  if (typeof facing === "object" && facing.type !== "yaw" && facing.type !== "toward") {
    const own: IGaitKnot[] = facing.type === "root" && facing.entity !== undefined ? walks(facing.entity) : [];
    const frame: IAutoMovieRigidTransform | undefined = own.length ? undefined : frameOf(facing);
    faced = own.length ? own : frame && [{ second: 0, position: frame.position, heading: soleHeading(frame) }];
  }
  const passed: (IAutoMovieRigidTransform | undefined)[] = (via ?? []).map(frameOf);
  for (const [k, frame] of passed.entries())
    if (!frame) return motionFailure("motion.travel", "reference", k, "a placed frame",
      "A frame on the way has no place when the route opens.", ["props", "via", k]);
  let gap: Scene["between"];
  if (between) {
    const first: IAutoMovieRigidTransform | undefined = frameOf(between.first), second: IAutoMovieRigidTransform | undefined = frameOf(between.second);
    if (!first || !second) return motionFailure("motion.travel", "reference", first ? "second" : "first", "a placed frame",
      "A side of the gap has no place when the route opens.", ["props", "between", first ? "second" : "first"]);
    gap = { first, second };
  }
  return { success: true, value: {
    target: place, between: gap, pass: pass && frameOf(pass.target), via: passed.map((frame): IAutoMovieVector3 => frame!.position),
    path, facing: faced, avoid: circles,
    beats: cadence && cues.filter(({ track, event }: Reader.ICue): boolean => track === cadence.cue && event === "beat")
      .map(({ filmSecond }: Reader.ICue): number => filmSecond - opens).sort((a: number, b: number): number => a - b),
  } };
}
