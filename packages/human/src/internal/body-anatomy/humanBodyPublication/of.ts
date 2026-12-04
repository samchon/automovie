import type { IAutoMovieHumanBodyLane, IAutoMovieLoftChain, IAutoMovieLoftContract, IAutoMovieLoftSectionFrame, IAutoMovieSolidBody } from "@automovie/interface";

export function of(
  chains: IAutoMovieLoftChain[],
  bodies: IAutoMovieSolidBody.IPublished[],
  diagnostics: IAutoMovieLoftContract.IDiagnostic[],
): IAutoMovieHumanBodyLane.IOutput {
  function finite(values: readonly number[] | undefined): boolean {
    return values === undefined || values.every((value: number): boolean => Math.abs(value) !== Infinity);
  }
  function plane(f: IAutoMovieLoftSectionFrame | undefined): boolean {
    return (
      f === undefined || [...f.origin, ...f.u, ...f.v].every((value: number): boolean => Math.abs(value) !== Infinity)
    );
  }
  function sound(c: IAutoMovieLoftChain): boolean {
    return c.layers.every(
      (l: IAutoMovieLoftChain.ILayer): boolean =>
        Math.abs(l.y) !== Infinity &&
        finite(l.coefficients) &&
        finite(l.slopes) &&
        finite(l.curvatures) &&
        finite(l.lift) &&
        finite(l.liftSlopes) &&
        plane(l.frame) &&
        plane(l.frameSlopes) &&
        plane(l.frameCurvatures),
    );
  }
  const dropped: Set<string> = new Set();
  const kept: IAutoMovieLoftChain[] = chains.filter(
    (c: IAutoMovieLoftChain): boolean => {
      if (sound(c)) return true;
      dropped.add(c.name);
      diagnostics.push({
        producer: `lane.${c.name}`,
        level: 6,
        contract: "overflow-free chain",
        detail: `${c.name} holds an overflowed number in a layer and is left out`,
      });
      return false;
    },
  );
  return {
    chains: kept,
    bodies: bodies.filter((b: IAutoMovieSolidBody.IPublished): boolean => {
      const lost: string[] = b.faces
        .map(
          (f: IAutoMovieSolidBody.IPublished["faces"][number]): string =>
            f.chain,
        )
        .filter((n: string): boolean => dropped.has(n));
      if (lost.length === 0) return true;
      diagnostics.push({
        producer: `lane.${b.name}`,
        level: 6,
        contract: "overflow-free chain",
        detail: `the body names ${lost.join(", ")}, chains left out, so it is left out`,
      });
      return false;
    }),
    diagnostics,
  };
}
