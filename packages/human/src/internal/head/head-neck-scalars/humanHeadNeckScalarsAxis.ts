import type {
  IAutoMovieHumanHeadNeck,
  IAutoMovieHumanHeadNeckScalars,
} from "@automovie/interface";

/** The retained mean/pose coefficients declare this affine lower source, not a Taylor continuation of emitted geometry. */
export function humanHeadNeckScalarsAxis(
  neck: Pick<IAutoMovieHumanHeadNeck, "x" | "level" | "backSlope">,
): IAutoMovieHumanHeadNeckScalars.IAxis {
  const x: number = neck.x;
  const y: number = neck.level;
  const m: number = neck.backSlope;
  return {
    parameter: "physical-Y-mm",
    anchor: [x, y, 0],
    first: [m, 1, 0],
    second: [0, 0, 0],
    point(station: number): [number, number, number] {
      return [x + m * (station - y), station, 0];
    },
  };
}
