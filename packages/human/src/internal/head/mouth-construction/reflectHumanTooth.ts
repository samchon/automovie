import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

/** The same tooth on the other side of the median plane. */
export function reflectHumanTooth(
  tooth: IAutoMovieHumanToothPlacement,
): IAutoMovieHumanToothPlacement {
  const side: IAutoMovieHumanToothPlacement["side"] = tooth.side === "left"
    ? "right"
    : "left";
  return {
    ...tooth,
    name: `${tooth.jaw}.${side}.${tooth.crown.name}`,
    side,
    neck: across(tooth.neck),
    axis: across(tooth.axis),
    along: across(tooth.along),
    out: across(tooth.out),
  };
}

function across([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [x, y, 0 - z];
}
