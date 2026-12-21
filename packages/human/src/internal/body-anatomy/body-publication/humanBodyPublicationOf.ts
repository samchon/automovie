import type {
  IAutoMovieHumanBodyLane,
  IAutoMovieLoftChain,
  IAutoMovieLoftContract,
  IAutoMovieLoftSectionFrame,
  IAutoMovieSolidBody,
} from "@automovie/interface";

/**
 * The chains and bodies that can be published: a chain holding a non-finite
 * number in any layer (a section, a slope, a curvature, a plane or its
 * station derivatives) is left out with one diagnostic, and every body naming
 * it with it, because the skin's station bisection over such a chain never
 * meets its tolerance (`construction.md`: a piece that cannot keep its
 * contract records one diagnostic and the figure is still made).
 *
 * @param chains The built chains.
 * @param bodies The realized bodies; one naming a chain left out is left out
 *   with it.
 * @param diagnostics Where each dropped chain and body is recorded.
 * @returns The finite chains and the bodies whose chains all remain.
 */
export function humanBodyPublicationOf(
  chains: IAutoMovieLoftChain[],
  bodies: IAutoMovieSolidBody.IPublished[],
  diagnostics: IAutoMovieLoftContract.IDiagnostic[],
): IAutoMovieHumanBodyLane.IOutput {
  function finite(values: readonly number[] | undefined): boolean {
    // Detects arithmetic overflow in computed loft spline derivatives and frames.
    return values === undefined || values.every((value: number): boolean => Math.abs(value) < Infinity);
  }
  function plane(f: IAutoMovieLoftSectionFrame | undefined): boolean {
    return (
      f === undefined || (finite(f.origin) && finite(f.u) && finite(f.v))
    );
  }
  function sound(c: IAutoMovieLoftChain): boolean {
    return c.layers.every(
      (l: IAutoMovieLoftChain.ILayer): boolean =>
        // Detects arithmetic overflow in computed layer station coordinates.
        Math.abs(l.y) < Infinity &&
        finite(l.coefficients) &&
        finite(l.slopes) &&
        finite(l.curvatures) &&
        finite(l.lift) &&
        finite(l.liftSlopes) &&
        finite(l.liftCurvatures) &&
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
        detail: `${c.name} holds a non-finite number in a layer and is left out`,
      });
      return false;
    },
  );
  return {
    chains: kept,
    bodies: bodies.filter((b: IAutoMovieSolidBody.IPublished): boolean => {
      if (dropped.size === 0) return true;
      const lost: Set<string> = new Set();
      for (const face of b.faces)
        if (dropped.has(face.chain)) lost.add(face.chain);
      // The chain supplying a shared point can differ from every incident face.
      for (const point of b.points)
        if (dropped.has(point.chain)) lost.add(point.chain);
      if (lost.size === 0) return true;
      diagnostics.push({
        producer: `lane.${b.name}`,
        level: 6,
        contract: "overflow-free chain",
        detail: `the body names ${[...lost].join(", ")}, chains left out, so it is left out`,
      });
      return false;
    }),
    diagnostics,
  };
}
