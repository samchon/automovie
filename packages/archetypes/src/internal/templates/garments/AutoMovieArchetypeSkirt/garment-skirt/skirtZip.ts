import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/**
 * The side of one panel between the hip and the waist, `<side>.hip`, which a zip splits
 * at each of its teeth into `<side>.hip`, `<side>.hip.1` and so on.
 *
 * Its points `zip.<i>` lie on the curve of that side, so that both lips have a vertex at
 * every tooth. They read the points of `skirtPoints`.
 *
 * @param up Whether the panel's outline walks the side from the hip to the waist.
 * @param teeth Shares of the way up. Absent: the side is sewn, in one run.
 */
export function skirtZip(
  side: "left" | "right",
  up: boolean,
  curve: Pick<IAutoMovieGarmentDeclaration.IRun, "segments" | "allowance">,
  teeth?: readonly number[],
): {
  points: readonly IAutoMovieGarmentDeclaration.Construction[];
  runs: readonly IAutoMovieGarmentDeclaration.IRun[];
} {
  const [from, to] = up
    ? [`${side}.seat`, `${side}.waist`]
    : [`${side}.waist`, `${side}.seat`];
  const bend: string = `${side}.above`;
  if (teeth === undefined)
    return { points: [], runs: [{ id: `${side}.hip`, from, bend, ...curve }] };
  const along: IAutoMovieGarmentDeclaration.ICurve = { from, bend, to };
  const names: readonly string[] = teeth.map((_, i) => `zip.${i}`);
  return {
    points: teeth.map((share, i) => ({
      type: "along",
      id: names[i]!,
      curve: along,
      fraction: up ? share : { at: 1, plus: { [`zip.${i}.share`]: -1 } },
    })),
    runs: [from, ...(up ? names : [...names].reverse())].map((start, i) => ({
      id: i === 0 ? `${side}.hip` : `${side}.hip.${i}`,
      from: start,
      along,
      opening: "zip",
      ...curve,
    })),
  };
}
