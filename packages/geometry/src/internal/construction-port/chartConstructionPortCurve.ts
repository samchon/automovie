import type { IAutoMovieConstructionPortLoop } from "@automovie/interface";

import type {
  IAutoMovieConstructionPortCurve,
} from "../../geometry/construction/IAutoMovieConstructionPortCurve";
import type {
  IAutoMovieConstructionPortField,
} from "../../geometry/construction/IAutoMovieConstructionPortField";
import { constructionPortAddress } from "./constructionPortAddress";
import { periodicConstructionPortField } from "./periodicConstructionPortField";
import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

export function chartConstructionPortCurve(
  loop: IAutoMovieConstructionPortLoop,
  count: number,
  preparedShare?: IAutoMovieConstructionPortField.IField,
): IAutoMovieConstructionPortCurve.IChart {
  if (loop.bend !== undefined)
    throw new Error(
      "A bent port loop has its chart in the sheared host chart; read it unbent there.",
    );
  const turn: number = 2 * Math.PI;
  function clock(k: number): number {
    return (turn * k) / count;
  }
  const shape: number[] | undefined = loop.shape;
  const sourceShape: boolean = loop.shapeSampling === "source";
  let field: IAutoMovieConstructionPortField.IField | undefined = preparedShare;
  if (shape !== undefined) {
    if (sourceShape) {
      if (shape.length < 3 || shape.some((x: number): boolean => x <= 0))
        throw new Error(
          "A source-sampled port loop shape requires at least 3 positive shares.",
        );
      if (field === undefined) {
        field = periodicConstructionPortField(shape);
        if (field.bounds[0] <= 0)
          throw new Error(
            "A source-sampled port loop shape is not positive everywhere between knots.",
          );
      }
    } else if (shape.length !== count) {
      throw new Error(
        `A column-sampled port loop shape requires ${count} shares, received ${shape.length}.`,
      );
    }
  }
  const [a, b]: [number, number] = [
    loop.semi.stationMetres * 1000,
    loop.semi.phaseRadians,
  ];
  const addresses: [number, number][] = Array.from(
    { length: count },
    (_: unknown, k: number): [number, number] => {
      let share: number = 1;
      if (shape !== undefined) {
        if (!sourceShape) {
          share = shape[k]!;
        } else {
          // Exact source knots preserve authored values without spline filter rounding;
          // non-divisor clocks read the original periodic cubic directly.
          const scaled: number = k * shape.length;
          share =
            scaled % count === 0
              ? shape[scaled / count]!
              : field!.at(clock(k))[0];
        }
      }
      return constructionPortAddress(loop, clock(k), share);
    },
  );
  const inward: [number, number][] = Array.from(
    { length: count },
    (_: unknown, k: number): [number, number] => [
      -a * cosBinary64(clock(k)),
      -loop.sense * b * sinBinary64(clock(k)),
    ],
  );
  return { addresses, inward };
}
