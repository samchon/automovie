import type { IDetailForm } from "./IDetailForm";
import { easedForm } from "./easedForm";
import { piecedForm } from "./piecedForm";

const AXES = ["x", "y", "z"] as const;
const LEATHER: IDetailForm.Dress = easedForm(0.25);

/**
 * A strap of doubled leather: a thinner middle between two folded edges that run along it.
 *
 * @param through The axis of its thickness.
 * @param run The axis along which it runs.
 * @param fittings What is set into its middle, in the same cell.
 */
export function strapForm(
  through: IDetailForm.Axis,
  run: IDetailForm.Axis,
  ...fittings: readonly IDetailForm.IPiece[]
): IDetailForm.Dress {
  const laid = (thick: number, long: number, wide: number) =>
    AXES.map((axis) =>
      axis === through
        ? thick
        : axis === run
          ? long
          : wide,
    ) as [number, number, number];
  return piecedForm(
    { dress: LEATHER, size: laid(0.6, 1, 1) },
    { dress: LEATHER, size: laid(1, 1, 0.2), at: laid(0, 0, 0.4) },
    { dress: LEATHER, size: laid(1, 1, 0.2), at: laid(0, 0, -0.4) },
    ...fittings,
  );
}
