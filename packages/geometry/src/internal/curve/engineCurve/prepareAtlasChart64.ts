import type { IAutoMovieTessellateParametricAtlas64 } from "@automovie/interface";

type Evaluate = IAutoMovieTessellateParametricAtlas64.IPatch["evaluate"];

/**
 * Read each point of a chart once.
 *
 * The rounds that settle its lattice, both ways of a round and the lattice at the end share most
 * of their points. Fixed counts and derivative bounds both avoid planning samples.
 */
export function prepareAtlasChart64(
  patch: IAutoMovieTessellateParametricAtlas64.IPatch,
): Evaluate {
  if (patch.bounds !== undefined || (typeof patch.stepsU === "number" && typeof patch.stepsV === "number"))
    return (u, v) => patch.evaluate(u, v);
  const read: Map<number, Map<number, ReturnType<Evaluate>>> = new Map();
  return (u, v) => {
    let line: Map<number, ReturnType<Evaluate>> | undefined = read.get(u);
    if (line === undefined) {
      line = new Map();
      read.set(u, line);
    }
    let jet: ReturnType<Evaluate> | undefined = line.get(v);
    if (jet === undefined) {
      jet = patch.evaluate(u, v);
      line.set(v, jet);
    }
    return jet;
  };
}
