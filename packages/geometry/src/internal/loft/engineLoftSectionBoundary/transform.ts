import type {
  IAutoMovieLoftSectionBoundaryControls,
} from "../../../geometry/loft/IAutoMovieLoftSectionBoundaryControls";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";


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
        return [Math.log(v), slope, second / v - slope * slope];
      }
      const slope: number = first / v / (1 - v);
      return [
        Math.log(v) - Math.log1p(-v),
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
