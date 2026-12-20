import type { IAutoMoviePhysicalJointAxis } from "@automovie/interface";

/** Read the order's axis indices; a repeated or missing axis throws. */
export function jointChartIndices(
  order: readonly IAutoMoviePhysicalJointAxis["axis"][],
): number[] {
  const result: number[] = order.map(
    (axis: IAutoMoviePhysicalJointAxis["axis"]): number =>
      axis === "x" ? 0 : axis === "y" ? 1 : 2,
  );
  if (
    result.length !== 3 ||
    result.some(
      (axis: number, index: number): boolean => result.indexOf(axis) !== index,
    )
  )
    throw new Error("A joint chart needs three distinct axes");
  return result;
}
