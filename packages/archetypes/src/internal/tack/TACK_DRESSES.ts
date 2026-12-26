import type { IDetailForm } from "../detail-forms/IDetailForm";
import { easedForm } from "../detail-forms/easedForm";
import { edgedForm } from "../detail-forms/edgedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";

const LEATHER: IDetailForm.Dress = easedForm(0.25);
const AXES = ["x", "y", "z"] as const;

/** A strap of doubled leather: a thinner middle between two folded edges that run along it. */
const strap = (through: IDetailForm.Axis, run: IDetailForm.Axis): IDetailForm.Dress => {
  const laid = (thick: number, long: number, wide: number) =>
    AXES.map((axis) => axis === through ? thick : axis === run ? long : wide) as [number, number, number];
  return piecedForm(
    { dress: LEATHER, size: laid(0.6, 1, 1) },
    { dress: LEATHER, size: laid(1, 1, 0.2), at: laid(0, 0, 0.4) },
    { dress: LEATHER, size: laid(1, 1, 0.2), at: laid(0, 0, -0.4) },
  );
};

/** A row of tufts across a brush, spread at their tips. */
const TUFTS: IDetailForm.Dress = edgedForm("y", "z", 0.3, [[0, 0.05], [0.12, 0], [0.7, 0.1], [1, 0.12]]);
const ROWS = 12;

/** What high detail shows of the tack that is worn or held apart from the animal. */
export const TACK_DRESSES = {
  halter: [
    [/^(crown|noseband)-(dorsal|ventral)$/, strap("z", "x")],
    [/^(crown|noseband)-(left|right)$/, strap("x", "z")],
    [/^cheek-/, strap("x", "y")],
    // A frame of four bars with its tongue across it.
    [/^buckle$/, piecedForm(
      ...[-0.4, 0.4].map((up): IDetailForm.IPiece => ({ dress: LEATHER, size: [1, 0.2, 0.7], at: [0, up, 0] })),
      ...[-0.42, 0.42].map((out): IDetailForm.IPiece => ({ dress: LEATHER, size: [0.16, 1, 0.7], at: [out, 0, 0] })),
      { dress: LEATHER, size: [0.94, 0.14, 1] },
    )],
  ],
  // A padded cuff under the strap that closes it.
  hobble: [[/Cuff$/, ringForm([
    [0.7, 0], [0.85, 0.05], [0.85, 0.3], [1, 0.34], [1, 0.66], [0.85, 0.7], [0.85, 0.95], [0.7, 1], [0, 1], [0, 0],
  ])]],
  lungeWhip: [
    // A bound grip between a butt cap and a collar.
    [/^handle$/, turnedForm([
      [0.7, 0], [1, 0.02], [1, 0.06], [0.86, 0.08],
      ...Array.from({ length: 16 }, (_, ring): IDetailForm.Meridian =>
        [[0.94, 0.095 + 0.052 * ring], [0.94, 0.115 + 0.052 * ring], [0.86, 0.13 + 0.052 * ring]]).flat(),
      [1, 0.94], [1, 0.98], [0.7, 1],
    ])],
    // The stock tapers to the keeper that holds the lash.
    [/^stock$/, turnedForm([[1, 0], [0.55, 0.98], [0.8, 0.984], [0.8, 1]])],
    [/^lash$/, turnedForm([[1, 0], [0.86, 1]])],
    [/^lashEnd$/, turnedForm([[0.86, 0], [0.72, 1]])],
    // The popper is knotted to the lash and frays at its end.
    [/^popper$/, turnedForm([[0.7, 0], [1, 0.06], [1, 0.12], [0.6, 0.2], [0.7, 0.7], [1, 1]])],
  ],
  groomingBrush: [
    [/^back$/, edgedForm("y", "x", 0.25, [[0, 0.02], [0.15, 0], [0.55, 0], [0.85, 0.02], [1, 0.06]])],
    // The first and the last row follow the round ends of the back.
    [/^bristles$/, piecedForm(...Array.from({ length: ROWS }, (_, row): IDetailForm.IPiece => ({
      dress: TUFTS,
      size: [row === 0 || row === ROWS - 1 ? 0.8 : 0.96, 1, 0.9 / ROWS],
      at: [0, 0, (row + 0.5) / ROWS - 0.5],
    })))],
  ],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
