import type {
  IAutoMovieGarmentSection,
  IAutoMovieGarmentWearer,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieHumanGarmentWearer as Wearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { prepareGarmentSection } from "./prepareGarmentSection";

/** A neutral binding only builds its section index on first demand. */
export function garmentWearerSection(
  wearer: IAutoMovieGarmentWearer,
): (center: IAutoMovieVector3) => Wearer.Result<IAutoMovieGarmentSection> {
  let cut: ReturnType<typeof prepareGarmentSection> | undefined;
  return (center) => {
    cut ??= prepareGarmentSection(wearer);
    const result = cut(center);
    if (!result.success) return result;
    const { frontLeft, frontRight, backLeft, backRight, points } = result.value;
    // Every edge of the section is straight, so each extreme is a vertex.
    let left: number = -Infinity;
    let right: number = Infinity;
    let front: number = -Infinity;
    let back: number = Infinity;
    for (const { x, y } of points) {
      left = Math.max(left, x);
      right = Math.min(right, x);
      front = Math.max(front, y);
      back = Math.min(back, y);
    }
    const width: number = left - right;
    const depth: number = front - back;
    return {
      ...result,
      value: {
        center: result.value.center,
        // Opposite extremes can span more than binary64 can represent.
        ...(width < Infinity && depth < Infinity && { shape: { width, depth } }),
        frontLeft,
        frontRight,
        backLeft,
        backRight,
      },
    };
  };
}
