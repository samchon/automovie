import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanJoints as Joints,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IFloorBearing } from "./IFloorBearing";
import type { IFloorRest } from "./IFloorRest";
import type { IFloorStage } from "./IFloorStage";
import { crawlGait } from "./crawlGait";
import { floorAttitude } from "./floorAttitude";
import { levelHeading } from "./levelHeading";
import { prepareFloorRests } from "./prepareFloorRests";
import { prepareFloorTrack } from "./prepareFloorTrack";
import { prepareHandFootRest } from "./prepareHandFootRest";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** The pelvis height of a body with its chest up, in statures, that the declaration documents. */
const PELVIS_HEIGHT: number = 0.22;

/**
 * Come onto the hands and knees or feet, travel on them and rise again.
 *
 * Two of the four supports swing in each half of a cycle while the others bear:
 * a hand with the opposite knee or foot, or both hands and then both legs. The
 * first is the trot of `mujoco_mpc` ff572a21, `mjpc/tasks/quadruped/quadruped.h:82`.
 * The trunk goes half a stride with each pair and rests where all four bear, so
 * every cycle repeats the one before.
 */
export function prepareCrawl(
  action: IHumanAction, part: Extract<IHumanAction.Part, { type: "crawl" | "crawlDown" }>,
  rig: IRig, placement: IAutoMovieRigidTransform, entered: readonly IAutoMovieJointPose[], times: ReadonlyMap<string, number>,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row } = action;
  function fail(reason: string): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
    return motionFailure("motion.crawl", "contact", row.action, "a timed crawl on the hands", reason);
  }
  if (!rig.skeleton || !rig.resolve) return fail("The crawl requires an articulated rig.");
  const start: number | undefined = times.get(part.props.start), end: number | undefined = times.get(part.props.end);
  if (start === undefined || end === undefined || !(start < end)) return fail("The crawl must end after it starts.");
  const rests = prepareFloorRests(rig);
  const heading: IAutoMovieQuaternion = levelHeading(placement.rotation);
  const entry: Joints.Angles = {};
  for (const { bone, flexion, abduction, twist } of entered) entry[bone] = [flexion ?? 0, abduction ?? 0, twist ?? 0];
  function stage(second: number, { pitch, joints, bearings }: IFloorRest): IFloorStage {
    return { second, rotation: floorAttitude(heading, 0, pitch, 0), joints: { ...entry, ...joints }, bearings };
  }
  const standing: boolean = row.entryBase === "standing" || row.entryBase === "crouched";
  const soles: readonly IFloorBearing[] = SIDES.map((side: AutoMovieHumanSide): IFloorBearing =>
    ({ part: `${side}Foot`, site: side === "left" ? "soleLeft" : "soleRight", kind: "plant" }));
  const kneeling: IFloorRest | string = rests("kneel");
  if (typeof kneeling === "string") return fail(kneeling);
  const bearings: readonly IFloorBearing[] = standing ? soles
    : row.entryBase === "kneeling" ? kneeling.bearings
    : row.entryBase === "seated" ? [{ part: "seat", site: rig.sites.has("seat") ? "seat" : "hips", kind: "seat" }, ...soles] : [];
  if (!bearings.length) return fail("The crawl starts on the feet, the knees or a seat on the floor.");
  const stages: IFloorStage[] = [{ second: start, rotation: placement.rotation, joints: entry, bearings, root: placement.position }];
  function close(lift?: number): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
    const last: IFloorStage = stages.at(-1)!;
    if (last.second < row.interval.end) stages.push({ ...last, second: row.interval.end, travel: undefined,
      bearings: last.bearings.map((item: IFloorBearing): IFloorBearing => ({ ...item, fresh: undefined, ahead: undefined })) });
    return prepareFloorTrack({ row, rig, joints: entered }, { stages, floor: placement.position.y,
      support: { kind: "ground", height: placement.position.y }, lift });
  }

  if (part.type === "crawlDown") {
    const palms: number | undefined = times.get(part.props.palms);
    if (palms === undefined || !(start < palms && palms <= end)) return fail("The palms land between the start and the end.");
    const down: IFloorRest | string = rests("quadruped");
    if (typeof down === "string") return fail(down);
    const prone: boolean = part.props.posture === "prone";
    const knees: number = prone ? (palms + end) / 2 : end;
    if (palms < knees && standing) {
      const bent: IFloorRest | string = prepareHandFootRest(rig);
      if (typeof bent === "string") return fail(bent);
      stages.push(stage(palms, bent), stage(knees, down));
    } else stages.push(stage(palms, down));
    if (prone) {
      if (!(stages.at(-1)!.second < end)) return fail("The body lies down after its palms and knees land.");
      const flat: IFloorRest | string = rests("prone");
      if (typeof flat === "string") return fail(flat);
      stages.push(stage(end, flat));
    } else if (stages.at(-1)!.second < end) stages.push(stage(end, down));
    return close();
  }

  const { props } = part;
  const { knees, paired, riseToStand } = crawlGait(props);
  const settled: number | undefined = props.settled === undefined ? undefined : times.get(props.settled);
  const { count, lift } = props;
  if (settled === undefined || !(start < settled && settled < end)) return fail("The crawl settles between its start and its end.");
  if (!Number.isSafeInteger(count) || count < 1 || !(lift > 0)) return fail("The crawl needs whole cycles and a swing clearance.");
  const local: IAutoMovieVector3 = props.chest === "up" ? V.scale(props.to, 1 / count) : { x: 0, y: 0, z: props.stride };
  if (local.y !== 0 || !(V.length(local) > 0)) return fail("The crawl travels along the floor.");
  let gait: IFloorRest | string;
  if (props.chest === "up") {
    if (knees) return fail("A body with its chest up bears on its feet.");
    // The feet lie ahead of the hands, so the way itself says which end leads.
    if (props.lead && !(local.z * (props.lead === "feet" ? 1 : -1) > 0)) return fail("The way does not go toward the leading " + props.lead + ".");
    if (rig.stature === undefined) return fail("The height of the pelvis needs the measured stature.");
    gait = prepareHandFootRest(rig, { height: (props.height ?? PELVIS_HEIGHT) * rig.stature, backbend: props.backbend === true });
  } else gait = knees ? rests("quadruped") : prepareHandFootRest(rig);
  if (typeof gait === "string") return fail(gait);
  // Toes drag behind a crawling knee and bear nothing.
  const four: readonly IFloorBearing[] = knees ? gait.bearings.filter(({ part: name }: IFloorBearing): boolean => !name.endsWith("Foot")) : gait.bearings;
  gait = { ...gait, bearings: four };
  if (standing && (knees || props.chest === "up")) {
    const way: IFloorRest | string = props.chest === "up" ? rests("sit") : prepareHandFootRest(rig);
    if (typeof way === "string") return fail(way);
    stages.push(stage((start + settled) / 2, way));
  }
  stages.push(stage(settled, gait));

  const stride: IAutoMovieVector3 = Q.rotateVector(heading, local);
  const half: IAutoMovieVector3 = V.scale(stride, 0.5);
  function early({ part: name }: IFloorBearing): boolean {
    return paired ? name.endsWith("Hand") : name === "leftHand" || (name.startsWith("right") && !name.endsWith("Hand"));
  }
  const period: number = (end - settled) / count;
  for (let k: number = 1; k <= 2 * count; ++k) {
    const first: boolean = k % 2 === 1;
    // The pair that lands halfway through a cycle is half a stride ahead of the trunk.
    stages.push({ ...stage(k === 2 * count ? end : settled + k * period / 2, gait), travel: half,
      bearings: four.map((item: IFloorBearing): IFloorBearing =>
        early(item) === first ? { ...item, fresh: true, ...(first ? { ahead: half } : {}) } : item) });
  }
  if (!riseToStand) return close(lift);
  if (!(end < row.interval.end)) return fail("The rise needs time after the last cycle.");
  if (knees) {
    const bent: IFloorRest | string = prepareHandFootRest(rig);
    if (typeof bent === "string") return fail(bent);
    stages.push(stage((end + row.interval.end) / 2, bent));
  }
  const upright: IAutoMovieRigidTransform = action.standingEntry ?? placement;
  stages.push({ second: row.interval.end, rotation: upright.rotation, joints: {}, bearings: soles,
    root: V.addScaled(upright.position, stride, count) });
  return close(lift);
}
