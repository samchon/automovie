import {
  AutoMovieGeometryGravity as Gravity,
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
import type { IClimbBody } from "./IClimbBody";
import type { IClimbMove } from "./IClimbMove";
import type { IGaitPlan } from "./IGaitPlan";
import type { IGaitRoot } from "./IGaitRoot";
import { assembleClimb } from "./assembleClimb";
import { timeReach } from "./timeReach";

type Part = IAutoMovieMotionHumanSupport.Part;

const OTHER: Readonly<Record<AutoMovieHumanSide, AutoMovieHumanSide>> = { left: "right", right: "left" };

/**
 * Plan a crossing beneath handholds that are taken in order.
 *
 * `swing` lets each hand go as the other grasps, and the hands pass each other. A
 * body on one hand is a pendulum, so each of its transfers lasts half a period
 * whatever the distance. `still` keeps both hands on: the front one takes the
 * next hold and the other the hold it left. `hooked` follows each such pair with
 * one foot after the other over the line, where the pose decides their places.
 *
 * @param props.root The entered root.
 * @param props.held What bears on entry. Feet that stand leave once both hands hold.
 * @param props.holds The handholds in order; a hand already on one stays there.
 * @param props.style How the body hangs.
 * @returns The plan, ending under the last holds. A refusal names a hold beyond
 *   the span of both arms.
 */
export function planCrossing(props: {
  root: IGaitRoot;
  held: ReadonlyMap<Part, IAutoMovieRigidTransform | null>;
  holds: readonly IAutoMovieRigidTransform[];
  style: "swing" | "still" | "hooked";
  body: IClimbBody;
  seconds?: number;
}): IAutoMovieResult<IGaitPlan, Registry.IRelative<string>, null> {
  const { held, holds, style, body, seconds } = props;
  const span: number = 2 * (body.reach - body.shoulder);
  for (let k: number = 1; k < holds.length; ++k) {
    const gap: number = V.distance(holds[k - 1]!.position, holds[k]!.position);
    if (gap > span) return motionFailure("motion.climb", "reach", gap, "at most " + span + " metres between holds",
      "Hold " + k + " lies " + (gap - span) + " metres beyond the span of both arms.", ["props", "route", "holds", k]);
  }

  const { heading } = props.root;
  const course: IAutoMovieVector3 = V.subtract(holds.at(-1)!.position, holds[0]!.position);
  const hands: Map<AutoMovieHumanSide, IAutoMovieRigidTransform> = new Map();
  for (const side of ["left", "right"] as const) {
    const place: IAutoMovieRigidTransform | null | undefined = held.get(`${side}Hand`);
    if (place) hands.set(side, place);
  }
  // The free hand goes first. With both alike it is the one on the side the body
  // travels to, or the right one where it travels along its facing.
  const sideways: number = V.dot(course, V.fromHeading(heading + 90));
  const lead: AutoMovieHumanSide = sideways > Math.abs(V.dot(course, V.fromHeading(heading))) ? "left" : "right";
  const front: AutoMovieHumanSide = hands.size !== 1 ? lead : hands.has("left") ? "right" : "left";
  const back: AutoMovieHumanSide = OTHER[front];

  const moves: IClimbMove[] = [];
  let root: IGaitRoot = props.root;
  let hanging: boolean = !held.has("leftFoot") && !held.has("rightFoot");
  // A body that hangs already keeps its place under its hands. Another one comes to
  // hang by straight arms.
  const offset: IAutoMovieVector3 = hanging && hands.size > 0 ? V.subtract(root.position, middle())
    : { x: 0, y: body.stand - body.reach, z: 0 };
  function middle(): IAutoMovieVector3 {
    return V.mean([...hands.values()].map(({ position }: IAutoMovieRigidTransform): IAutoMovieVector3 => position));
  }
  function hang(): IGaitRoot {
    return { position: V.add(middle(), offset), heading };
  }
  function take(side: AutoMovieHumanSide, hold: IAutoMovieRigidTransform): void {
    const from: IAutoMovieVector3 = hands.get(side)?.position
      ?? V.add(root.position, { x: 0, y: body.rest - body.stand, z: 0 });
    const distance: number = V.distance(from, hold.position);
    if (hands.has(side) && distance === 0) return;
    hands.set(side, hold);
    if (hanging) root = hang();
    moves.push({ effector: `${side}Hand`, place: hold, root, seconds: timeReach(`${side}Hand`, distance, 0) });
  }
  function release(side: AutoMovieHumanSide): void {
    moves.push({ effector: `${side}Hand`, root, seconds: 0 });
  }
  function hook(travel: number): void {
    for (const side of [front, back]) moves.push({ effector: `${side}Foot`, place: null, root,
      seconds: timeReach(`${side}Foot`, travel, 0) });
  }

  if (hands.size === 0) {
    take(back, holds[0]!);
    take(front, holds[1]!);
  }
  if (!hanging) {
    hanging = true;
    root = hang();
    if (style === "hooked") hook(body.reach);
    else for (const side of [front, back]) moves.push({ effector: `${side}Foot`, root, seconds: 0 });
  }
  if (style !== "swing") for (let k: number = 1; k < holds.length; ++k) {
    const before: number = moves.length;
    take(front, holds[k]!);
    take(back, holds[k - 1]!);
    if (style === "hooked" && moves.length > before) hook(V.distance(holds[k - 1]!.position, holds[k]!.position));
  } else {
    const rest: readonly IAutoMovieRigidTransform[] = holds.slice(1).filter((hold: IAutoMovieRigidTransform): boolean =>
      [...hands.values()].every(({ position }: IAutoMovieRigidTransform): boolean => V.distance(position, hold.position) > 0));
    // A body on two hands first lets the rear one go.
    let next: AutoMovieHumanSide = front;
    if (hands.size === 2 && rest.length) {
      next = V.dot(hands.get(front)!.position, course) < V.dot(hands.get(back)!.position, course) ? front : back;
      release(next);
    }
    // Half the period of a point mass under the hand.
    const half: number = Math.PI * Math.sqrt((body.reach - body.centre) / Gravity.STANDARD);
    for (const [k, hold] of rest.entries()) {
      const old: AutoMovieHumanSide = OTHER[next];
      hands.set(next, hold);
      // The last swing carries the body on under the hand that stays.
      if (k === rest.length - 1) hands.delete(old);
      root = hang();
      moves.push({ effector: `${next}Hand`, place: hold, root, seconds: half });
      hands.delete(old);
      release(old);
      next = old;
    }
  }
  return { success: true, value: assembleClimb({ root: props.root, held, moves, seconds }) };
}
