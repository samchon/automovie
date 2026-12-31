import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { easedForm } from "../detail-forms/easedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { ringForm } from "../detail-forms/ringForm";
import { strapForm } from "../detail-forms/strapForm";

const PLATE: IDetailForm.Dress = easedForm(0.25);

/** A plate hammered thinner than the rolls along its two upright edges and its hem. */
const hemmed = (through: "x" | "z"): IDetailForm.Dress => {
  const laid = (
    thick: number,
    long: number,
    wide: number,
  ): IDetailForm.IPiece["size"] =>
    through === "x" ? [thick, long, wide] : [wide, long, thick];
  return piecedForm(
    { dress: PLATE, size: laid(0.7, 1, 1) },
    { dress: PLATE, size: laid(1, 1, 0.03), at: laid(0, 0, 0.485) },
    { dress: PLATE, size: laid(1, 1, 0.03), at: laid(0, 0, -0.485) },
    { dress: PLATE, size: laid(1, 0.03, 1), at: laid(0, -0.485, 0) },
  );
};

/** A shell with a roll along its lower and its upper edge. */
const rolled = (width: number): IDetailForm.Dress => ringForm([
  [0.8, 0],
  [1, scaled<never>(0.25, width)],
  [1, width],
  [0.75, scaled<never>(1.2, width)],
  [0.75, difference<never>(1, scaled<never>(1.2, width))],
  [1, difference<never>(1, width)],
  [1, difference<never>(1, scaled<never>(0.25, width))],
  [0.8, 1],
  [0, 1],
  [0, 0],
]);

/**
 * What high detail shows of armour: the edges that its smiths rolled or doubled. The thickness
 * of the plates is the declared one there, and thinner between. Mail stays a surface.
 */
export const ARMOUR_DRESS: readonly IDetailForm.Row[] = [
  // A doubled brow band under a skull that is thickest at its crown.
  [/^bowl$/, ringForm([[1, 0], [1, 0.09], [0.75, 0.1], [0.75, 0.5], [1, 0.8], [1, 1], [0, 1, -1], [0, 0]])],
  [/^upper$/, ringForm([[0.75, 0], [0.75, 0.94], [1, 0.95], [1, 1], [0, 1], [0, 0]])],
  [/^lower$/, ringForm([[0.8, 0], [1, 0.02], [1, 0.08], [0.75, 0.1], [0.75, 1], [0, 1], [0, 0]])],
  [/^visor$/, rolled(0.12)],
  [/^visor-(left|right)$/, rolled(0.08)],
  [/^visor-(left|right)-pin$/, ROUND_DRESSES.bar],
  // The brim is flat, so that its wall is told across it and its thickness upward.
  [/^brim$/, ringForm([
    [0, 0.15], [0.9, 0.15], [0.92, 0], [0.98, 0], [1, 0.2], [1, 0.8], [0.98, 1], [0.92, 1], [0.9, 0.9], [0.05, 0.9], [0, 1],
  ])],
  [/^(cuff|guard|guard-back)$/, rolled(0.04)],
  [/^(front|back)(-(left|right)-shoulder)?$/, hemmed("z")],
  [/^(left|right)$/, hemmed("x")],
  [/^(left|right)-strap$/, strapForm("y", "z")],
  [/^(fingertips|thumb-tip)$/, PLATE],
];
