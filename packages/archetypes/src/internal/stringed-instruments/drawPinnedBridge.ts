import type { IAutoMovieModelDeclaration, IAutoMovieModelElement } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { plateForm } from "../detail-forms/plateForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** A bridge seen from above, its length along the first axis, with a belly behind the pins. */
const PLATE: IDetailForm.Dress = plateForm("y", [
  [1, -0.55], [1, 0.75], [0.96, 0.9], [0.5, 0.95], [0.4, 1], [-0.4, 1], [-0.5, 0.95], [-0.96, 0.9], [-1, 0.75],
  [-1, -0.55], [-0.96, -0.7], [-0.5, -0.76], [-0.3, -1], [0.3, -1], [0.5, -0.76], [0.96, -0.7],
], [], { inset: 0.05, run: 0.3 });

const PIN: IDetailForm.Dress = turnedForm([[0.5, 0], [0.62, 0.4], [1, 0.45], [1, 0.62], [0.8, 0.88], [0.4, 1], [0, 1]]);

/**
 * A guitar's bridge glued to its top: a low plate, the higher middle under the strings and
 * a pin at the end of each string.
 */
export function drawPinnedBridge<D extends string>(
  { size: { x, y, z } }: IDetailForm.ICell<D>,
  parts: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[],
): IDetailForm.Form<D> {
  const body = (dress: IDetailForm.Dress, size: IDetailForm.ICell<D>["size"]) =>
    dress<D>({ size }) as IDetailForm.Body<D>["form"];
  const pin = body(PIN, { x: scaled(0.16, x), y: scaled(0.7, y), z: scaled(0.16, x) });
  const ends = parts.flatMap(({ id, shape }) => {
    if (shape.type !== "strut" || !/^string\dTail$/.test(id)) return [];
    const across = shape.from.offset?.z;
    return across === undefined ? [] : [across];
  });
  return Sketch.group<D>([
    { form: body(PLATE, { x, y: scaled(0.72, y), z }), offset: { y: scaled(-0.14, y) } },
    { form: body(PLATE, { x: scaled(0.94, x), y, z: scaled(0.52, z) }) },
    ...ends.map((across) => ({ form: pin, offset: { x: scaled(-0.15, x), y: scaled(0.42, y), z: across } })),
  ]);
}
