import type { IAutoMovieRigSymmetry } from "@automovie/interface";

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
 * @param places Ids of the sites and the effectors.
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
  return {
    id: MODEL_MIRROR,
    map: { type: "mirror", point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
    parts: paired
      .filter((pair) => pair.every((id) => names.has(id)))
      .flatMap(([left, right]): readonly IAutoMovieRigSymmetry.IPart[] => [
        { from: left, to: right },
        { from: right, to: left },
      ]),
    values: [
      ...joints.flatMap(({ id, kind, abduction, twist }) =>
        kind === "ball"
          ? [
              ...(held(abduction) ? [] : [opposed(id, "abduction")]),
              ...(held(twist) ? [] : [opposed(id, "twist")]),
            ]
          : [],
      ),
      ...turned.map((id) => opposed(id)),
    ],
  };
}

/** Whether a joint cannot leave rest about an axis. */
function held(limit: ISidedJoint["twist"]): boolean {
  return limit?.min === 0 && limit.max === 0;
}

function opposed(of: string, axis?: string): IAutoMovieRigSymmetry.IValue {
  return {
    coordinate: { of, ...(axis === undefined ? {} : { axis }) },
    factor: -1,
    offset: 0,
  };
}
