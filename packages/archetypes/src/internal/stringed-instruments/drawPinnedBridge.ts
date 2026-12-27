import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { IDetailForm } from "../detail-forms/IDetailForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { plateForm } from "../detail-forms/plateForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** A bridge seen from above, its length along the first axis, with a belly behind the pins. */
const PLATE: IDetailForm.Dress = plateForm(
  "y",
  [
    [1, -0.55],
    [1, 0.75],
    [0.96, 0.9],
    [0.5, 0.95],
    [0.4, 1],
    [-0.4, 1],
    [-0.5, 0.95],
    [-0.96, 0.9],
    [-1, 0.75],
    [-1, -0.55],
    [-0.96, -0.7],
    [-0.5, -0.76],
    [-0.3, -1],
    [0.3, -1],
    [0.5, -0.76],
    [0.96, -0.7],
  ],
  [],
  { inset: 0.05, run: 0.3 },
);

/** A low plate and the higher middle under the strings. */
const BRIDGE: IDetailForm.Dress = piecedForm(
  { dress: PLATE, size: [1, 0.72, 1], at: [0, -0.14, 0] },
  { dress: PLATE, size: [0.94, 1, 0.52] },
);

/** A pin that holds the end of a string in the middle of the bridge. */
const PIN: IDetailForm.Dress = piecedForm({
  dress: turnedForm([
    [0.5, 0],
    [0.62, 0.4],
    [1, 0.45],
    [1, 0.62],
    [0.8, 0.88],
    [0.4, 1],
    [0, 1],
  ]),
  size: [0.16, 0.7, [0, 0.16]],
  at: [-0.15, 0.42, 0],
});

/** A guitar's bridge glued to its top, with a pin at the end of each string. */
export function drawPinnedBridge<D extends string>(
  parts: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[],
): IDetailForm.Form<D> {
  return {
    type: "finish",
    bodies: [
      { form: BRIDGE },
      ...parts.flatMap(({ id, shape }) => {
        if (shape.type !== "strut" || !/^string\dTail$/.test(id)) return [];
        const across = shape.from.offset?.z;
        // Metres from the middle of the bridge, where no unit is stated.
        return across === undefined ? [] : [{ form: PIN, at: { z: [0, across] as const } }];
      }),
    ],
  };
}
