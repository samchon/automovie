import type { IDetailForm } from "./IDetailForm";
import { piecedForm } from "./piecedForm";

/**
 * Equal layers one on another along local Y, the first and the last flush with the ends,
 * such as the plates of a weight stack.
 *
 * @param gap The way between two layers, a share of a layer's height.
 */
export function layeredForm(
  count: number,
  dress: IDetailForm.Dress,
  gap: number = 0.08,
): IDetailForm.Dress {
  const height: number = 1 / (count + gap * (count - 1));
  return piecedForm(...Array.from({ length: count }, (_, layer): IDetailForm.IPiece => ({
    dress,
    size: [1, height, 1],
    at: [0, height * (0.5 + layer * (1 + gap)) - 0.5, 0],
  })));
}
