import { AutoMovieCoreMotionSampling } from "@automovie/core";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
} from "@automovie/interface";

import { humanConicSectionMatchShoulders } from "../conic-section/humanConicSectionMatchShoulders";
import { humanConicSectionPrepare } from "../conic-section/humanConicSectionPrepare";
import type { IHumanConicLoftResolver } from "./IHumanConicLoftResolver";
import { humanConicLoftReader } from "./humanConicLoftReader";

/**
 * Prepare a family's section resolution with every station's chain memoized.
 *
 * The resolution is the body's moved verbatim from `humanConicLoftPart`: the
 * field vector read at the station, resolved through the layout, with the
 * declared curvature match applied at its share of the span. Resolution never
 * reads `reliefs`, so one resolver serves a family's reliefs-stripped probe
 * builds and its full build alike; keying it to the family object keeps it
 * call-scoped, with no state shared across constructions.
 *
 * @param family The authored definition; only its `knots`, `values`, `layout`
 *   and `curvatureMatch` are read.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Across a leaf's probe and final builds one station resolves once; a hit is the identical chain, bit-identical to a fresh resolution.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The cache dies with the caller's construction invocation; nothing is retained between families or calls.
 */
export function humanConicLoftResolver(
  family: Pick<
    IAutoMovieHumanConicLoft.IFamily,
    "knots" | "values" | "layout" | "curvatureMatch"
  >,
): IHumanConicLoftResolver {
  const read: (s: number) => number[] = humanConicLoftReader(family);
  const resolveSection: (
    values: readonly number[],
  ) => IAutoMovieHumanConicSection.IChain = humanConicSectionPrepare(
    family.layout,
  );
  const match: IAutoMovieHumanConicLoft.ICurvatureMatch | undefined =
    family.curvatureMatch;
  const smoother: (u: number) => number =
    AutoMovieCoreMotionSampling.prepareMinimumJerk().share;
  const cache: Map<number, IAutoMovieHumanConicSection.IChain> = new Map();
  const resolver: IHumanConicLoftResolver = {
    reads: 0,
    hits: 0,
    resolve(station: number): IAutoMovieHumanConicSection.IChain {
      ++resolver.reads;
      const hit: IAutoMovieHumanConicSection.IChain | undefined = cache.get(
        station,
      );
      if (hit !== undefined) {
        ++resolver.hits;
        return hit;
      }
      const chain: IAutoMovieHumanConicSection.IChain = resolveSection(
        read(station),
      );
      if (match !== undefined) {
        const [start, enter, leave, end] = match.stations;
        const share: number =
          smoother((station - start) / (enter - start)) *
          smoother((end - station) / (end - leave));
        if (share !== 0) {
          const { anchor } = match;
          const shoulders: number[] = chain.input.shoulders;
          const previous: number =
            (anchor + shoulders.length - 1) % shoulders.length;
          [shoulders[previous], shoulders[anchor]] =
            humanConicSectionMatchShoulders(
              chain.input,
              family.layout,
              anchor,
              share,
            );
        }
      }
      cache.set(station, chain);
      return chain;
    },
  };
  return resolver;
}
