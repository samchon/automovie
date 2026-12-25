import type {
  IAutoMovieRigCoordinate,
  IAutoMovieRigSymmetry,
} from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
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
export function mirrorSides(
  joints: readonly ISidedJoint[],
  places: readonly string[],
  paired: readonly (readonly [left: string, right: string])[],
  turned: readonly string[],
): IAutoMovieRigSymmetry {
  const names: ReadonlySet<string> = new Set([
    ...joints.map(({ id }) => id),
    ...places,
  ]);
  const opposed: readonly IAutoMovieRigCoordinate[] = [
    ...joints.flatMap(({ id: of, kind, abduction, twist }) =>
      kind === "ball"
        ? [
            ...(held(abduction) ? [] : [{ of, axis: "abduction" }]),
            ...(held(twist) ? [] : [{ of, axis: "twist" }]),
          ]
        : [],
    ),
    ...turned.map((of) => ({ of })),
  ];
  const [sides] = sidesAlike(
    paired.filter((pair) => pair.every((id) => names.has(id))),
    "x",
    opposed,
  );
  return { ...sides!, id: MODEL_MIRROR };
}

/** Whether a joint cannot leave rest about an axis. */
function held(limit: ISidedJoint["twist"]): boolean {
  return limit?.least === 0 && limit.most === 0;
}

