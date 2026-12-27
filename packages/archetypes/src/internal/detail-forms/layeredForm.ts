import type { IDetailForm } from "./IDetailForm";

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
  return {
    type: "finish",
    bodies: [
      {
        form: dress,
        size: { y: height },
        at: { y: height - 1 },
        repeat: { type: "row", count, step: { y: 2 * height * (1 + gap) } },
      },
    ],
  };
}
