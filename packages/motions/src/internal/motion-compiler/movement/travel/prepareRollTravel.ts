import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieAngleRange,
  IAutoMovieJoint,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionTravelRoll,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { MovementResult } from "../MovementResult";
import { refuseMovement } from "../refuseMovement";
import type { IMovementMove } from "./IMovementMove";
import type { IMovementTravel } from "./IMovementTravel";
import { prepareMovementReach } from "./prepareMovementReach";
import type { IMovementReader } from "./IMovementReader";
import { prepareMovementReader } from "./prepareMovementReader";
import type { IMovementRig } from "./IMovementRig";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Roll wheels without slip over the ground their slide travels.
 *
 * A wheel's point on the ground stands still, so a wheel of radius `r` whose
 * axle `a` is carried along `d` turns by `d . (a x up) / r`.
 *
 * @param travel The wheels.
 * @param path Where the movement declares them.
 * @param rig The moved entity's joints.
 * @param instants The cues published by the other travels.
 * @param slides The prepared moves of the slide, in film order.
 * @returns The wheels' moves, or a finding for a slide that never moves, a wheel
 *   that cannot turn along it or a cue no travel publishes.
 */
export function prepareRollTravel(
  travel: IAutoMovieMotionTravelRoll,
  path: string,
  rig: IMovementRig,
  instants: readonly IAutoMovieMotionEntityPlan.IInstant[],
  slides: readonly IMovementMove[],
):MovementResult<IMovementTravel> {
  const { links, diameter, along, start }: IAutoMovieMotionTravelRoll = travel;
  const slide = rig.joint(along, ["prismatic"], `${path}.along`);
  if (!slide.success) return slide;
  const [first]: readonly IMovementMove[] = slides;
  const last: IMovementMove | undefined = slides[slides.length - 1];
  if (first === undefined || last === undefined)
    return refuseMovement(
      {
        kind: "topology",
        path: `${path}.along`,
        value: along,
        expected: "a slide another travel moves",
        reason: `No travel moves ${along}, so nothing rolls the wheels.`,
        fix: "Give the slide a travel, or leave the wheels at rest.",
        location: rig.location,
      },
      null,
    );
  const begin: number | undefined =
    typeof start === "string"
      ? instants.find(({ name }): boolean => name === start)?.time
      : (start ?? first.start);
  if (begin === undefined)
    return refuseMovement(
      {
        kind: "temporal",
        path: `${path}.start`,
        value: start,
        feasible: {
          kind: "alternatives",
          values: instants.map(({ name }): string => name),
        },
        expected: "a cue of this movement",
        reason: `No travel publishes ${String(start)}.`,
        fix: "Name a cue of another travel.",
        location: rig.location,
      },
      null,
    );
  const way: IAutoMovieVector3 = axis(along, slide.value.axis);
  const { at: value, reach }: IMovementReader = prepareMovementReader(slides);
  const opening: number = value(begin);
  const moves: IMovementMove[] = [];
  for (const [i, link] of links.entries()) {
    const place: string = `${path}.links[${i}]`;
    const joint = rig.joint(link, ["revolute", "continuous"], place);
    if (!joint.success) return joint;
    const forward: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
      axis(link, (joint.value as Extract<IAutoMovieJoint, { type: "continuous" }>).axis),
      UP,
    );
    const width: number = AutoMovieCoreVector3.length(forward);
    if (width === 0)
      return refuseMovement(
        {
          kind: "topology",
          path: place,
          value: link,
          expected: "a wheel on a level axle",
          reason: `${link} turns about the upright, so it cannot roll.`,
          fix: "Name the wheels that stand on the ground.",
          location: rig.location,
        },
        null,
      );
    /** Degrees a metre of the slide. */
    const turn: number =
      (AutoMovieCoreVector3.dot(way, forward) / width / (diameter / 2)) *
      (1 / AutoMovieCoreQuaternion.DEG2RAD);
    moves.push({
      link,
      path: place,
      start: begin,
      end: Math.max(begin, last.end),
      settled: Math.max(begin, last.settled),
      at: (t: number): number => (t <= begin ? 0 : turn * (value(t) - opening)),
      reach: (from: number, to: number): IAutoMovieAngleRange => {
        const { min, max }: IAutoMovieAngleRange = reach(
          Math.max(from, begin),
          Math.max(to, begin),
        );
        // A wheel square to the slide never turns, however far that runs.
        return turn === 0
          ? { min: 0, max: 0 }
          : prepareMovementReach.hull([turn * (min - opening), turn * (max - opening)]);
      },
    });
  }
  return { success: true, value: { moves } };

  /** A joint's unit axis at rest in the entity's frame. */
  function axis(link: string, local: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieCoreQuaternion.rotateVector(
      rig.rest(link).rotation,
      AutoMovieCoreVector3.normalize(local),
    );
  }
}
