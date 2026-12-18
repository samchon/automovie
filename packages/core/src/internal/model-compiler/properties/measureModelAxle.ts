import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { UP } from "../../vectors/vector3/UP";
import { createModelError } from "../createModelError";

/**
 * The middle of the axle that two wheels share, at the pose they are given in.
 *
 * Each wheel spins on a knob whose local Y lies along the model's X, with its
 * centre above the floor. The two centres differ in X alone. A turning site,
 * when given, lies on the axle's middle. Every fault is reported on the site
 * that has it.
 *
 * @param archetype The family's name, which refusals carry.
 * @param left The left wheel's spin.
 * @param right The right wheel's spin, which a skewed pair is reported on.
 * @param pivot The site the axle turns about, when it steers.
 * @returns The axle's middle, or the findings on the sites.
 */
export function measureModelAxle(
  archetype: string,
  left: IAutoMovieAffordance,
  right: IAutoMovieAffordance,
  pivot?: IAutoMovieAffordance,
): IAutoMovieResult<IAutoMovieVector3, IAutoMovieArchetypeError, null> {
  const errors: IAutoMovieArchetypeError[] = [];
  for (const contact of [left, right]) {
    if (!(contact.frame.translation.y > 0))
      report(
        contact,
        "Towing requires actual wheel centres with positive ground clearance",
        "place the wheel centre above the ground by its rolling radius",
      );
    const axis: IAutoMovieVector3 = rotateVector(contact.frame.rotation, UP);
    if (
      contact.kind !== "knob" ||
      Math.abs(Math.abs(axis.x) - 1) > TOLERANCE ||
      Math.abs(axis.y) > TOLERANCE ||
      Math.abs(axis.z) > TOLERANCE
    )
      report(
        contact,
        "Declared towing wheel spins must rotate about the transverse axle",
        "use a wheel spin contact with its local Y axis along the cart's X axis",
      );
  }
  const a: IAutoMovieVector3 = left.frame.translation;
  const b: IAutoMovieVector3 = right.frame.translation;
  const scale: number = Math.max(
    Math.abs(a.x),
    Math.abs(a.y),
    Math.abs(a.z),
    Math.abs(b.x),
    Math.abs(b.y),
    Math.abs(b.z),
  );
  if (
    Math.abs(a.y - b.y) > TOLERANCE * scale ||
    Math.abs(a.z - b.z) > TOLERANCE * scale ||
    a.x === b.x
  ) {
    report(
      right,
      "The declared towing wheels must share one transverse axle",
      `align ${right.id} with ${left.id} in height and depth and leave a positive track width`,
    );
    return { success: false, value: null, errors };
  }
  const middle: IAutoMovieVector3 = {
    x: a.x / 2 + b.x / 2,
    y: a.y / 2 + b.y / 2,
    z: a.z / 2 + b.z / 2,
  };
  if (pivot !== undefined) {
    const p: IAutoMovieVector3 = pivot.frame.translation;
    if (p.x !== middle.x || p.y !== middle.y || p.z !== middle.z)
      report(
        pivot,
        "The actual front steering pivot must lie on the declared wheel axle",
        "align the steering contact with the two front wheel centres",
      );
  }
  return errors.length === 0
    ? { success: true, value: middle }
    : { success: false, value: null, errors };

  function report(
    contact: IAutoMovieAffordance,
    reason: string,
    fix: string,
  ): void {
    errors.push(
      createModelError({
        kind: "affordance",
        archetype,
        axis: "affordance",
        path: contact.id,
        value: contact.frame,
        reason,
        fix,
      }),
    );
  }
}

/** The relative error of a placed frame's axis or of a pair's centres. */
const TOLERANCE: number = 64 * Number.EPSILON;
