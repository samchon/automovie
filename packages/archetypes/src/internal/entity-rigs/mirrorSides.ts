import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigSymmetry,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { scaled } from "../authored-measures/scaled";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { IMidlineTurn } from "./IMidlineTurn";
import type { ISidedJoint } from "./ISidedJoint";
import { MODEL_MIRROR } from "./MODEL_MIRROR";

/**
 * The map that changes the left and the right of a model whose median plane is
 * `X = 0`, by the pairs that its builder states. A pair of which the model lacks a
 * member is left out.
 *
 * A bend about the animal's left looks alike in a mirror, while a swing aside and
 * a twist turn the other way. An axis that is held at rest has no value and is
 * left out. What has no counterpart maps onto itself.
 *
 * @param joints Every joint.
 * @param places Ids of the sites and the ends.
 * @param paired The id on the left and its counterpart on the right.
 * @param turned Joints of one axis whose turn changes its sense.
 */
export function mirrorSides<D extends string>(
  joints: readonly ISidedJoint<D>[],
  places: readonly string[],
  paired: readonly (readonly [left: string, right: string])[],
  turned: readonly (string | IMidlineTurn<D>)[],
): IAutoMovieModelDeclaration.IBind<IAutoMovieRigSymmetry, D> {
  const names: ReadonlySet<string> = new Set([
    ...joints.map(({ id }) => id),
    ...places,
  ]);
  const [sides] = sidesAlike(paired.filter((pair) => pair.every((id) => names.has(id))));
  const values: IAutoMovieModelDeclaration.IBind<IAutoMovieRigSymmetry.IValue, D>[] = [];
  for (const joint of joints) {
    if (joint.kind !== "ball") continue;
    for (const axis of ["abduction", "twist"] as const) {
      // Both limits are measured from rest. A reflected range may still contain
      // the expressions for the opposite limb even when both limits bind to zero.
      const range = joint[axis];
      values.push({
        coordinate: { of: joint.id, axis }, factor: -1, offset: 0,
        enabled: range === undefined
          ? joint.enabled
          : scaled<D>(joint.enabled ?? 1, {
              operator: ">",
              left: larger<D>(range.most, difference<D>(0, range.least)),
              right: 0,
            }),
      });
    }
  }
  for (const turn of turned)
    values.push({
      coordinate: { of: typeof turn === "string" ? turn : turn.of }, factor: -1, offset: 0,
      ...(typeof turn === "string" ? {} : { enabled: turn.enabled }),
    });
  return { ...sides!, id: MODEL_MIRROR, values };
}
