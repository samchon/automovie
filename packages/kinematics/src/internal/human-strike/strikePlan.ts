import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal as Goal,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
  IAutoMovieMotionHumanWeapon as Weapon,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IStrikePlan } from "./IStrikePlan";

export function strikePlan(
  row: Reader.IAction,
  part: Extract<IHumanAction.Part, { type: "strike" | "reachStrike" }>,
): IAutoMovieResult<IStrikePlan, IAutoMovieCompilerFinding, null> {
  const path: string[] = [row.action, part.type];
  let strike: Weapon.IStrike<string>;
  let goal: Goal;
  if (part.type === "reachStrike") {
    const { drive, corrections, side, limb, start, time, end, through, follow, windup, bend, impact } = part.props;
    goal = part.props.goal;
    if (!limb.startsWith(side)) return motionFailure("motion.strike", "side", side, limb,
      "The reaching side disagrees with the limb.", path);
    if (drive.type !== "speed" || corrections?.length || goal.approach || goal.setback !== undefined ||
        goal.retreat !== undefined || goal.freedom || goal.margin || goal.delay !== undefined || goal.tolerance)
      return motionFailure("motion.strike", "service", row.action, "a direct strike at stated speed",
        "This reach requires a launch, correction or constrained goal solve.", path);
    strike = { limb, start, time, end, through, follow, windup, bend, impact, speed: drive.speed,
      target: goal.target, effector: goal.effector, outcome: { type: "land" } };
  } else {
    strike = part.props;
    const { limb, aim, outcome, taken, effector } = strike;
    if (strike.target.type === "surfacePatch" &&
        "kind" in strike.target.of && strike.target.of.kind === "none")
      return motionFailure("motion.strike", "reference", strike.target.of.kind, "a placed target surface",
        "A strike needs a placed surface to drive into.", [...path, "at"]);
    if (taken && (effector?.type !== "held" || outcome.type !== "land" ||
        strike.follow !== 0 || strike.end !== undefined))
      return motionFailure("motion.strike", "conflict", row.action, "a stopped held strike with no return",
        "The blade cannot be carried aside from this strike.", path);
    if (!limb || (outcome.type !== "land" && outcome.type !== "feint" && outcome.type !== "miss" &&
        outcome.type !== "stop") || aim?.variation ||
        strike.recourse?.length || strike.tracking === "corrected")
      return motionFailure("motion.strike", "service", outcome.type, "a choreographed limb landing, miss, stop or feint",
        "The strike needs a trunk, encounter, variation or recruitment solve.", path);
    const side: AutoMovieHumanSide = limb.startsWith("left") ? "left" : "right";
    goal = {
      target: strike.target, align: "contact", track: strike.tracking === "launch" ? "frozen" : "live",
      effector: effector ?? (limb.endsWith("Arm") ? { type: "hand", side } : { type: "foot", side }),
      ...(aim && { offset: { position: { x: aim.x, y: 0, z: aim.z }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }),
    };
  }
  const { limb, speed, windup, bend, swing, taken, outcome } = strike;
  const feint: number | undefined = outcome.type === "feint"
    ? outcome.share
    : undefined;
  const clearance: number | undefined = outcome.type === "miss"
    ? outcome.clearance
    : undefined;
  const stop: true | undefined = outcome.type === "stop" ? true : undefined;
  const follow: number | undefined = feint !== undefined
    ? 0
    : (strike.follow ?? (strike.throughTime === undefined ? 0 : undefined));
  if (!limb || speed === undefined || strike.peak || strike.impact !== undefined || follow === undefined ||
      (bend && bend.type !== "pole") || windup?.bend)
    return motionFailure("motion.strike", "service", row.action, "contact speed, travel and an optional bend pole",
      "Peak timing, unbound travel and joint presets need separate laws.", path);
  const side: AutoMovieHumanSide = limb.startsWith("left") ? "left" : "right";
  const { effector } = goal;
  const validBrace = strike.brace === undefined || (
    strike.brace.flexion >= -360 && strike.brace.flexion <= 360 &&
    strike.brace.twist >= -360 && strike.brace.twist <= 360
  );
  if (strike.brace !== undefined && (!validBrace || effector.type !== "hand" ||
      !bend || !windup?.target || windup.rotation || !strike.end || outcome.type !== "land"))
    return motionFailure("motion.strike", "conflict", row.action, "a braced hand landing with a pole and return",
      "A braced wrist needs an elbow pole, chamber point and no conflicting rotation.", [...path, "brace"]);
  if (("side" in effector && side !== effector.side) ||
      (effector.type === "foot" && !limb.endsWith("Leg")) ||
      ((effector.type === "hand" ||
        effector.type === "held") &&
        !limb.endsWith("Arm")))
    return motionFailure("motion.strike", "side", limb, "a matching effector and limb",
      "The declared effector cannot be driven by this chain.", path);
  const direction: Vector = strike.through ?? { x: 0, y: -1, z: 0 };
  // Drake a09e1934 math/rotation_matrix.h:743-760,965-968 and
  // math/test/rotation_matrix_test.cc:159-177, diagonal of R * R^T.
  if (Math.abs(V.dot(direction, direction) - 1) > 128 * Number.EPSILON ||
      speed <= 0 || follow < 0 ||
      (feint !== undefined && (feint <= 0 || feint >= 1)) ||
      (clearance !== undefined && clearance <= 0) ||
      (swing !== undefined && effector.type !== "held"))
    return motionFailure("motion.strike", "range", row.action, "unit direction and valid stroke distances and speed",
      "The strike parameters are outside their domains.", path);
  const times: Map<string, number> = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const start: number | undefined = times.get(strike.start);
  const contact: number | undefined = times.get(strike.time);
  const back: number | undefined = strike.end === undefined
    ? undefined
    : times.get(strike.end);
  const delivery: number | undefined = strike.windupTime === undefined
    ? windup || swing
      ? undefined
      : start
    : times.get(strike.windupTime);
  const turn: number | undefined = strike.throughTime === undefined
    ? follow === 0
      ? contact
      : undefined
    : times.get(strike.throughTime);
  if (start === undefined || contact === undefined || delivery === undefined || turn === undefined ||
      row.entry > start || start > delivery || delivery >= contact ||
      (follow === 0 ? turn !== contact : turn <= contact) ||
      (strike.end !== undefined && (back === undefined || turn >= back)))
    return motionFailure("motion.strike", "timing", row.action, "ordered launch, windup, contact, turn and return",
      "The stroke is missing an instant or lacks time for the declared travel.", path);
  return {
    success: true,
    value: {
      limb,
      side,
      goal,
      start,
      delivery,
      contact,
      turn,
      back,
      end: Math.min(back ?? row.interval.end, row.interval.end),
      speed,
      direction,
      follow,
      brace: strike.brace,
      swing,
      windup,
      pole: bend?.target,
      taken,
      feint,
      clearance,
      stop,
      launch: strike.tracking === "launch",
    },
  };
}
