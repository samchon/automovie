import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanJoints as Joints,
  IAutoMoviePerformanceReader as Reader,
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
import { floorAttitude } from "./floorAttitude";
import { levelHeading } from "./levelHeading";
import { prepareFloorRests } from "./prepareFloorRests";
import { prepareFloorTrack } from "./prepareFloorTrack";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** Regions that the seat of a posture covers. */
const SEATED: ReadonlySet<string> = new Set(["hipLeft", "hipRight", "seat"]);

/**
 * Lower a body from its feet or knees to a floor posture, stage by stage.
 *
 * Each declared stage is a rest. A knee that leads lands halfway, in a half kneel
 * over the other foot. A hand that a stage names lands halfway as well, while the
 * earlier supports still bear, so it is down before the weight comes onto the seat.
 */
export function prepareLieDown(
  action: IHumanAction, part: Extract<IHumanAction.Part, { type: "lieDown" }>,
  rig: IRig, placement: IAutoMovieRigidTransform, entered: readonly IAutoMovieJointPose[],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row } = action;
  const { route, on } = part.props;
  function fail(reason: string): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
    return motionFailure("motion.lieDown", "parameter", row.action, "a descent to the floor", reason, ["props", "route"]);
  }
  if (!rig.skeleton || !rig.resolve) return fail("The descent requires an articulated rig.");
  if (on) return fail("A descent onto a named surface has no law yet.");
  const times: ReadonlyMap<string, number> = new Map(row.instants.map(({ name, filmSecond }): [string, number] => [name, filmSecond]));
  const start: number | undefined = times.get(part.props.start);
  if (start === undefined) return fail("The descent has no start.");
  const rests = prepareFloorRests(rig);
  const heading: IAutoMovieQuaternion = levelHeading(placement.rotation);
  function posed({ pitch, turn }: IFloorRest): IAutoMovieQuaternion {
    return Q.multiply(floorAttitude(heading, 0, pitch, 0), Q.prepareAxisAngle(UP)(turn));
  }

  const entry: Joints.Angles = {};
  for (const { bone, flexion, abduction, twist } of entered) entry[bone] = [flexion ?? 0, abduction ?? 0, twist ?? 0];
  const bearings: readonly IFloorBearing[] | string = enter();
  if (typeof bearings === "string") return fail(bearings);
  const stages: IFloorStage[] = [{ second: start, rotation: placement.rotation, joints: entry, bearings, root: placement.position }];
  const unbalanced: Reader.IAction["interval"][] = [];
  for (const stage of route) {
    const from: IFloorStage = stages.at(-1)!;
    const second: number | undefined = times.get(stage.time);
    if (second === undefined || !(second > from.second)) return fail("The floor stages must be strictly ordered.");
    const rest: IFloorRest | string = rests(stage.posture, stage.posture === "sitSide" ? stage.legs : undefined);
    if (typeof rest === "string") return fail(rest);
    const middle: number = (from.second + second) / 2;
    if (stage.balance === "free") unbalanced.push({ start: from.second, end: second });

    const hands: IFloorBearing[] = [];
    for (const region of stage.touches ?? []) {
      const side: AutoMovieHumanSide | undefined = region === "palmLeft" ? "left" : region === "palmRight" ? "right" : undefined;
      if (side) hands.push({ part: `${side}Hand`, site: region, kind: "bear", region });
      else if (!SEATED.has(region) && !rest.bearings.some((item: IFloorBearing): boolean => item.region === region))
        return fail("The descent has no bearing for the region " + region + ".");
    }
    const lands: readonly IFloorBearing[] = hands.filter(({ part: hand }: IFloorBearing): boolean =>
      !from.bearings.some((item: IFloorBearing): boolean => item.part === hand));
    const rotation: IAutoMovieQuaternion = posed(rest);
    const joints: Joints.Angles = { ...entry, ...rest.joints };
    if (stage.posture === "kneel" && stage.lead) {
      const lead: AutoMovieHumanSide = stage.lead, trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
      // The other foot stays where it stood, below a level thigh and an upright shin.
      stages.push({ second: middle, rotation, joints: { ...joints,
        [`${trail}UpperLeg`]: [90, 0, 0], [`${trail}LowerLeg`]: [90, 0, 0], [`${trail}Foot`]: [0, 0, 0], [`${trail}Toes`]: [0, 0, 0] },
        bearings: [
          ...rest.bearings.filter(({ part: name }: IFloorBearing): boolean => name.startsWith(lead))
            .map((item: IFloorBearing): IFloorBearing => item.part.endsWith("Foot") ? { ...item, fresh: true } : item),
          ...from.bearings.filter(({ part: name }: IFloorBearing): boolean => name === `${trail}Foot`),
        ] });
      stages.push({ second, rotation, joints, bearings: rest.bearings.map((item: IFloorBearing): IFloorBearing =>
        item.part === `${trail}Foot` ? { ...item, fresh: true } : item) });
      continue;
    }
    if (lands.length) stages.push({ second: middle, bearings: [...from.bearings, ...lands],
      rotation: Q.prepareSlerp(from.rotation, rotation)(0.5), joints: halfway(from.joints, joints) });
    stages.push({ second, rotation, joints, bearings: [...rest.bearings, ...hands.filter(({ part: hand }: IFloorBearing): boolean =>
      !rest.bearings.some((item: IFloorBearing): boolean => item.part === hand))] });
  }
  const last: IFloorStage = stages.at(-1)!;
  if (last.second < row.interval.end) stages.push({ ...last, second: row.interval.end });
  return prepareFloorTrack({ row, rig, joints: entered }, { stages, floor: placement.position.y,
    support: { kind: "ground", height: placement.position.y }, unbalanced });

  /** What bears as the body starts down. */
  function enter(): readonly IFloorBearing[] | string {
    if (row.entryBase === "standing" || row.entryBase === "crouched") return SIDES.map((side: AutoMovieHumanSide): IFloorBearing =>
      ({ part: `${side}Foot`, site: side === "left" ? "soleLeft" : "soleRight", kind: "plant" }));
    if (row.entryBase !== "kneeling") return "The descent starts on the feet or the knees.";
    const rest: IFloorRest | string = rests("kneel");
    return typeof rest === "string" ? rest : rest.bearings;
  }
}

function halfway(from: Joints.Angles, to: Joints.Angles): Joints.Angles {
  const mixed: Joints.Angles = {};
  for (const bone of new Set([...Object.keys(from), ...Object.keys(to)] as Bone[])) {
    const a = (from[bone] ?? [0, 0, 0]) as readonly number[], b = (to[bone] ?? [0, 0, 0]) as readonly number[];
    mixed[bone] = [(a[0]! + b[0]!) / 2, (a[1]! + b[1]!) / 2, (a[2]! + b[2]!) / 2];
  }
  return mixed;
}
