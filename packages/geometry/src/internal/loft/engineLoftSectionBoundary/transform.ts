import type {
  IAutoMovieLoftSectionBoundaryControls,
} from "../../../geometry/loft/IAutoMovieLoftSectionBoundaryControls";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";
import { logBinary64 } from "../../binary64/binary64Operations";

/** Transform endpoint inputs to log and logit controls by the chain rule. */
export function transform(
  inputs: IAutoMovieLoftViewRead.IJets,
): IAutoMovieLoftSectionBoundaryControls {
  const jets: IAutoMovieViewSectionField.IStationJet[] = [...inputs.extents, ...inputs.shoulders].map(
    (
      jet: IAutoMovieViewSectionField.IStationJet,
      q: number,
    ): IAutoMovieViewSectionField.IStationJet => {
      const [v, first, second]: IAutoMovieViewSectionField.IStationJet = jet;
      if (q < 4) {
        const slope: number = first / v;
        return [logBinary64(v), slope, second / v - slope * slope];
      }
      const slope: number = first / v / (1 - v);
      return [
        logBinary64(v) - log1pBinary64(-v),
        slope,
        second / v / (1 - v) + (2 * v - 1) * slope * slope,
      ];
    },
  );
  return {
    value: jets.map(
      (jet: IAutoMovieViewSectionField.IStationJet): number => jet[0],
    ),
    slope: jets.map(
      (jet: IAutoMovieViewSectionField.IStationJet): number => jet[1],
    ),
    curvature: jets.map(
      (jet: IAutoMovieViewSectionField.IStationJet): number => jet[2],
    ),
  };
}

function log1pBinary64(x: number): number {
  const u: number = 1 + x;
  if (u === 1) return x;
  const d: number = u - 1;
  return logBinary64(u) * (x / d);
}
