import type { IAutoMovieHumanConicLoft, IAutoMovieHumanConicRecentre, IAutoMovieHumanConicSection } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";
import { AutoMovieHumanConicSection } from "../../../generation/AutoMovieHumanConicSection";
import { AutoMovieHumanF1Centres } from "../../../generation/AutoMovieHumanF1Centres";

export function centreLine(family: IAutoMovieHumanConicLoft.IFamily, choice: "path" | "sections", scale?: number): IAutoMovieHumanConicRecentre.ILine {
  if (choice === "path") return { u: family.knots.map((): number => 0), v: family.knots.map((): number => 0) };
  const read: (s: number) => number[] = AutoMovieHumanConicLoft.reader(
    family,
  );
  function reach(s: number): number {
    const chain: IAutoMovieHumanConicSection.IChain = AutoMovieHumanConicSection.resolve(
      read(s),
      family.layout,
    );
    return chain.guides.reduce((sum: number, k: number): number => sum + Math.hypot(chain.input.points[k]![0], chain.input.points[k]![1]), 0) / chain.guides.length;
  }
  const knots: readonly number[] = family.knots;
  const width: number = scale ?? knots.reduce((sum: number, s: number): number => sum + reach(s), 0) / knots.length;
  if (width < 0) throw new Error("centre line needs a nonnegative smoothing scale");
  const centres: [number, number][] = AutoMovieHumanF1Centres.offsets(family).map(
    (o: AutoMovieHumanF1Centres.IOffset): [number, number] => o.centroid,
  );
  const median: boolean = family.layout.mirror || family.layout.anchors.some((anchor: IAutoMovieHumanConicSection.IAnchor): boolean => anchor.mid === true);

  // Each knot stands for half the path to each neighbour, so unevenly spaced knots average as the path they sample.
  const span: number[] = knots.map(
    (s: number, k: number): number => ((knots[k + 1] ?? s) - (knots[k - 1] ?? s)) / 2,
  );
  function smoothed(component: 0 | 1): number[] {
    return knots.map((s: number, k: number): number => {
      if (width === 0) return centres[k]![component];
      let [sum, total]: [number, number] = [0, 0];
      knots.forEach((other: number, j: number): void => {
        const weight: number = span[j]! * Math.exp(-(((other - s) / width) ** 2) / 2);
        sum += weight * centres[j]![component];
        total += weight;
      });
      return sum / total;
    });
  }
  return {
    u: smoothed(0),
    v: median ? knots.map((): number => 0) : smoothed(1),
  };
}
