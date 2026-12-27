import type { IAutoMovieModelDrawingFinish } from "@automovie/interface";

import type { IDetailForm } from "./IDetailForm";

/** Several closed bodies that show one part together. */
export function piecedForm(
  ...pieces: readonly IDetailForm.IPiece[]
): IDetailForm.Dress {
  return {
    type: "finish",
    unit: "x",
    bodies: pieces.map((
      { dress, size, at, turn, round },
    ): IAutoMovieModelDrawingFinish.IBody => {
      const [count, phase = 0] = round ?? [1];
      return {
        form: dress,
        size: axes(size, 1),
        // A place is told in whole sizes from the middle, and a finish counts half of them.
        ...(at && { at: axes(at, 2) }),
        ...(turn && { turn }),
        ...(round && {
          repeat: { type: "round", count, ...(phase !== 0 && { from: (360 * phase) / count }) },
        }),
      };
    }),
  };
}

type Axes = NonNullable<IAutoMovieModelDrawingFinish.IBody["size"]>;

function axes([x, y, z]: IDetailForm.IPiece["size"], scale: number): Axes {
  const measure = (
    value: IDetailForm.Measure,
  ): IAutoMovieModelDrawingFinish.Measure =>
    typeof value === "number"
      ? scale * value
      : [scale * value[0], scale * value[1]];
  return { x: measure(x), y: measure(y), z: measure(z) };
}
