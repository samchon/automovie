import { AutoMovieEngineViewChain } from "@automovie/engine";
import type { IAutoMovieHumanConicLoft, IAutoMovieHumanConicRecentre, IAutoMovieHumanConicSection } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";
import { AutoMovieHumanConicSection } from "../../../generation/AutoMovieHumanConicSection";
import { AutoMovieHumanF1Trunk } from "../../native-body/AutoMovieHumanF1Trunk";

import { SCALE_SHARE } from "./SCALE_SHARE";
import { centroid } from "./centroid";

export function line(family: IAutoMovieHumanConicLoft.IFamily = AutoMovieHumanF1Trunk, share: number = SCALE_SHARE): IAutoMovieHumanConicRecentre.ILine {
  if (share < 0) throw new Error("trunk centre: the smoothing share must be nonnegative");
  const knots: readonly number[] = family.knots;
  const read: (s: number) => number[] = AutoMovieHumanConicLoft.reader(
    family,
  );
  const centres: [number, number][] = [];
  let reach: number = 0;
  for (const s of knots) {
    const chain: IAutoMovieHumanConicSection.IChain = AutoMovieHumanConicSection.resolve(
      read(s),
      family.layout,
    );
    centres.push(centroid(AutoMovieEngineViewChain.of(chain.input)));
    reach += chain.guides.reduce((sum: number, k: number): number => sum + Math.hypot(chain.input.points[k]![0], chain.input.points[k]![1]), 0) / chain.guides.length;
  }
  const width: number = (share * reach) / knots.length;
  const median: boolean = family.layout.mirror || family.layout.anchors.some((anchor: IAutoMovieHumanConicSection.IAnchor): boolean => anchor.mid === true);

  // Each knot stands for half the path to each neighbour, so unevenly spaced knots average as the path they sample.
  const span: number[] = knots.map(
    (s: number, k: number): number => ((knots[k + 1] ?? s) - (knots[k - 1] ?? s)) / 2,
  );
  function smoothed(component: 0 | 1): number[] {
    return knots.map((s: number, k: number): number => {
      let [sum, total]: [number, number] = [0, 0];
      knots.forEach((other: number, j: number): void => {
        const weight: number = width === 0
          ? j === k
            ? 1
            : 0
          : span[j]! * Math.exp(-(((other - s) / width) ** 2) / 2);
        sum += weight * centres[j]![component];
        total += weight;
      });
      return Math.round((100 * sum) / total) / 100;
    });
  }
  return {
    u: smoothed(0),
    v: median ? knots.map((): number => 0) : smoothed(1),
  };
}
