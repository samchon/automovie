import type { IAutoMovieConstructionRealization } from "@automovie/interface";

/**
 * Numerical display budgets for the neutral master, in metres. Thin only
 * the draw grid. Keep every anatomical source, cut and intersection rail.
 * The axial cap bounds spacing on straight spans where chord error is zero.
 * Axis-aligned phase counts double from digits to limbs and again around
 * the trunk and head. Test both sides on the final joined surface.
 */
export function humanBodyMasterGrid(
  names: Iterable<string>,
  stationChord: number,
): Map<string, IAutoMovieConstructionRealization.IFaceGrid> {
  const grid: Map<string, IAutoMovieConstructionRealization.IFaceGrid> = new Map();
  for (const name of names) {
    const region: string = name.split(".", 1)[0]!;
    const [phases, maxStationStep]: [number, number] =
      name === "head.mass" || name === "trunk"
        ? [64, 0.012]
        : region === "finger" || region === "toe"
          ? [16, 0.005]
          : region === "arm" || region === "leg"
            ? [32, 0.020]
            : [32, 0.006];
    // Control the missing source meridians independently of axial thinning.
    // The folds at facial openings retain their own explicit phase grids.
    const refine = ["arm", "leg", "foot", "gluteal", "trunk"].includes(region);
    grid.set(name, {
      phases,
      maxStationStep,
      stationChord,
      ...(refine ? { phaseChord: stationChord } : {}),
    });
  }
  return grid;
}
