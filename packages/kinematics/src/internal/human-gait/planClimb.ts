import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanSupport,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IClimbBar } from "./IClimbBar";
import type { IClimbBody } from "./IClimbBody";
import type { IClimbMove } from "./IClimbMove";
import type { IGaitPlan } from "./IGaitPlan";
import type { IGaitRoot } from "./IGaitRoot";
import type { IGaitStance } from "./IGaitStance";
import { assembleClimb } from "./assembleClimb";
import { seekHolds } from "./seekHolds";
import { settleRoot } from "./settleRoot";
import { timeReach } from "./timeReach";

type Places = Record<AutoMovieHumanSide, IAutoMovieRigidTransform>;
type Part = IAutoMovieMotionHumanSupport.Part;

/** A move that knows where it came from, so a climb also runs backwards. */
interface IClimbStep {
  effector?: "leftHand" | "rightHand" | "leftFoot" | "rightFoot";
  from?: IAutoMovieRigidTransform;
  to?: IAutoMovieRigidTransform;
  before: IGaitRoot;
  after: IGaitRoot;
}

/**
 * Plan a climb up or down bars that hands and feet hold: a rope, a pole or a tree.
 *
 * Both hands go one after the other to the highest hold within reach of the
 * feet. Both feet then go to the highest one the folded legs reach, so one limb
 * moves at a time. The root rises or sinks only as far as those holds demand and
 * stands upright at the end. A descent is the ascent of the same bars backwards.
 *
 * Only heights choose a hold. Whether an arm or a leg arrives there is the pose's
 * question.
 *
 * @param props.entry The entered root and the places of both feet.
 * @param props.held The holds that the hands have on entry.
 * @param props.goal The height both feet end at, or their places on the ground.
 * @param props.lead The limbs' leading side.
 * @returns The plan. A refusal names the first height without a hold above it.
 */
export function planClimb(props: {
  entry: IGaitStance;
  held: Partial<Places>;
  hands: readonly IClimbBar[];
  feet: readonly IClimbBar[];
  body: IClimbBody;
  goal: number | Places;
  lead: AutoMovieHumanSide;
  seconds?: number;
}): IAutoMovieResult<IGaitPlan, Registry.IRelative<string>, null> {
  const { entry, held, body, goal, lead, seconds } = props;
  const stood: number = heightOf(entry.feet);
  const wanted: number = typeof goal === "number" ? goal : heightOf(goal);
  const climbs: boolean = wanted > stood;
  function refuse(at: number, limb: "hand" | "foot", reach: number): IAutoMovieResult.IFailure<null, Registry.IRelative<string>> {
    return motionFailure("motion.climb", "reach", at, "a " + limb + "hold at most " + reach + " metres above the feet",
      "No " + limb + "hold lies between the feet at " + at + " metres and " + (at + reach) + " metres.", ["props", "route"]);
  }

  // The lower end of the climb. A place in the middle of a line is a hold of its own.
  let base: Places;
  if (climbs) base = entry.feet;
  else if (typeof goal !== "number") base = goal;
  else {
    const lock: ReturnType<typeof seekHolds> = seekHolds({ bars: props.feet, over: -Infinity, limit: goal + body.feet.above / 2,
      root: entry.root, spread: body.feet, lead });
    if (!lock || lock.height < goal - Film.FILM_REFINEMENT) return motionFailure("motion.climb", "reach", goal,
      lock ? "the hold at " + lock.height + " metres" : "a height on the line",
      "No foothold lies at the height the feet end at.", ["props", "route"]);
    base = lock.places;
  }
  const steps: IClimbStep[] = [];
  const feet: Places = { ...base };
  const hands: Partial<Places> = climbs ? { ...held } : {};
  const order: readonly AutoMovieHumanSide[] = lead === "left" ? ["left", "right"] : ["right", "left"];
  let root: IGaitRoot = over(sole() + body.stand);
  // The lower foot bears the straight leg.
  function sole(): number {
    return Math.min(feet.left.position.y, feet.right.position.y);
  }
  function over(y: number): IGaitRoot {
    const { heading } = entry.root;
    return { position: { ...settleRoot({ reference: entry, feet, heading })!.position, y }, heading };
  }
  // The arms hang the root and the folded legs lift it; straight legs hold it down.
  function follow(): IGaitRoot {
    const grips: number[] = [hands.left, hands.right].flatMap((place?: IAutoMovieRigidTransform): number[] =>
      place ? [place.position.y - body.reach + body.stand] : []);
    const least: number = Math.max(Math.max(feet.left.position.y, feet.right.position.y) + body.crouch, ...grips);
    return over(Math3.clamp(root.position.y, least, sole() + body.stand));
  }
  function move(limb: "Hand" | "Foot", from: Partial<Places>, to: Places): void {
    for (const side of order) {
      const step: Pick<IClimbStep, "effector" | "from" | "to"> = { effector: `${side}${limb}`, from: from[side], to: to[side] };
      from[side] = to[side];
      const before: IGaitRoot = root;
      root = follow();
      steps.push({ ...step, before, after: root });
    }
  }

  const top: number = climbs ? wanted : stood;
  while (heightOf(feet) < top - Film.FILM_REFINEMENT) {
    const low: number = sole();
    const grip: ReturnType<typeof seekHolds> = seekHolds({ bars: props.hands, over: gripped(hands), limit: low + body.reach,
      root: entry.root, spread: body.hands, lead });
    if (grip) move("Hand", hands, grip.places);
    else if (!hands.left && !hands.right) return refuse(low, "hand", body.reach);
    const fold: number = body.stand - body.crouch;
    // The upper of two feet on a line stands above their middle.
    const lock: ReturnType<typeof seekHolds> = seekHolds({ bars: props.feet, over: heightOf(feet),
      limit: Math.min(top + body.feet.above / 2, low + fold), root: entry.root, spread: body.feet, lead });
    if (!lock) return refuse(low, "foot", fold);
    move("Foot", feet, lock.places);
  }
  const last: ReturnType<typeof seekHolds> = seekHolds({ bars: props.hands, over: gripped(hands), limit: sole() + body.reach,
    root: entry.root, spread: body.hands, lead });
  if (last) move("Hand", hands, last.places);
  // An upright body leaves a hold behind that lies below its hanging hands.
  for (const side of order) if (hands[side] && hands[side].position.y < sole() + body.rest) {
    steps.push({ effector: `${side}Hand`, from: hands[side], before: root, after: root });
    delete hands[side];
  }
  const upright: IGaitRoot = over(sole() + body.stand);
  if (upright.position.y > root.position.y) steps.push({ before: root, after: upright });

  // Backwards, the hands keep the line's lowest holds unless the feet reach the ground.
  const grounded: boolean = typeof goal !== "number";
  const course: readonly IClimbStep[] = climbs ? steps : [...steps].reverse().flatMap(
    ({ effector, from, to, before, after }: IClimbStep): IClimbStep[] =>
      effector?.endsWith("Hand") && !from && !grounded ? [] : [{ effector, from: to, to: from, before: after, after: before }]);
  const moves: IClimbMove[] = course.map(({ effector, from, to, before, after }: IClimbStep): IClimbMove => {
    const rise: number = after.position.y - before.position.y;
    if (!effector) return { seconds: timeReach("seat", 0, rise), root: after };
    // A free hand starts from the body's side.
    const side: IAutoMovieVector3 = V.add(before.position, { x: 0, y: body.rest - body.stand, z: 0 });
    return { effector, place: to, root: after,
      seconds: timeReach(effector, V.distance(from?.position ?? side, to?.position ?? side), rise) };
  });
  const holds: Map<Part, IAutoMovieRigidTransform> = new Map<Part, IAutoMovieRigidTransform>([
    ["leftFoot", entry.feet.left], ["rightFoot", entry.feet.right]]);
  if (held.left) holds.set("leftHand", held.left);
  if (held.right) holds.set("rightHand", held.right);
  return { success: true, value: assembleClimb({ root: entry.root, held: holds, moves, seconds }) };
}

function heightOf({ left, right }: Places): number {
  return (left.position.y + right.position.y) / 2;
}

function gripped({ left, right }: Partial<Places>): number {
  return left && right ? (left.position.y + right.position.y) / 2 : -Infinity;
}
