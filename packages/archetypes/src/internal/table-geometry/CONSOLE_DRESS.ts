import type { IDetailForm } from "../detail-forms/IDetailForm";
import { JOINERY_DRESSES as JOINERY } from "../detail-forms/JOINERY_DRESSES";
import { framed } from "../detail-forms/framed";

/**
 * What each part of a control console shows in high detail: a work surface with a rolled
 * edge between two boards, before a bay whose blank panels lie back in their frame.
 */
export const CONSOLE_DRESS: readonly IDetailForm.Row[] = [
  [/^surface$/, JOINERY.top],
  [/^panel-(left|right)$/, JOINERY.board],
  [/^equipment$/, framed("z", { wide: 0.06 }, false, [3, 4])],
];
