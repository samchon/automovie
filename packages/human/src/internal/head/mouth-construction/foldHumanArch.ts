import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanMouthPrior,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { reflectHumanTooth } from "./reflectHumanTooth";

/**
 * One jaw's teeth as one row on the right side, from the midline back.
 *
 * The lining, the tongue and the palate have one form for both sides. Each pair of
 * teeth stands in the middle of its two places and takes the larger widths and
 * depths, so what lies round the row holds both sides. A place is empty only where
 * both teeth are lost. Two sides that reflect each other give the right one.
 */
export function foldHumanArch(
  teeth: readonly IAutoMovieHumanToothPlacement[],
  jaw: IAutoMovieHumanToothPlacement["jaw"],
): IAutoMovieHumanToothPlacement[] {
  const row = (
    side: IAutoMovieHumanToothPlacement["side"],
  ): IAutoMovieHumanToothPlacement[] =>
    teeth.filter((tooth) => tooth.jaw === jaw && tooth.side === side);
  const [right, left] = [row("right"), row("left").map(reflectHumanTooth)];
  const [long, short] = right.length < left.length
    ? [left, right]
    : [right, left];
  return long.map((a, i): IAutoMovieHumanToothPlacement => {
    const b: IAutoMovieHumanToothPlacement | undefined = short[i];
    if (b === undefined) return a;
    const middle = (
      key: "neck" | "axis" | "along" | "out",
    ): AutoMovieVector3Tuple =>
      AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(a[key], b[key]), 0.5);
    const direction = (key: "axis" | "along" | "out"): AutoMovieVector3Tuple =>
      AutoMovieGeometrySolidVector.unit(middle(key)) ?? a[key];
    const { missing, ...crown }: IAutoMovieHumanMouthPrior.ITooth = a.crown;
    return {
      ...a,
      crown: {
        ...crown,
        width: Math.max(crown.width, b.crown.width),
        depth: Math.max(crown.depth, b.crown.depth),
        neck: Math.max(crown.neck, b.crown.neck),
        height: (crown.height + b.crown.height) / 2,
        wear: ((crown.wear ?? 0) + (b.crown.wear ?? 0)) / 2,
        ...(missing && b.crown.missing && { missing }),
      },
      neck: middle("neck"),
      axis: direction("axis"),
      along: direction("along"),
      out: direction("out"),
    };
  });
}
