import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
} from "@automovie/interface";

import { AutoMovieEngineMatrix4 } from "../../math/AutoMovieEngineMatrix4";

/** Prepare a tolerant lookup of element rest-pose world matrices.
 *
 * Compute parent-world times child-local TRS in column-major order. Moving
 * parts stay at their authored rest transforms. Missing ids, broken chains
 * and cycles return null so placement can run beside record validation.
 * The first duplicate declaration wins. An unchanged record can reuse its
 * lookup and the matrix arrays memoized on their first read.
 */
export function builtElementRestMatrices(
  environment: IAutoMovieBuiltEnvironment,
): (id: string) => number[] | null {
  const byId: Map<string, IAutoMovieBuiltElement> = new Map();
  for (const element of environment.elements)
    if (!byId.has(element.id)) byId.set(element.id, element);
  const memo: Map<string, number[] | null> = new Map();
  const visiting: Set<string> = new Set();
  function read(id: string): number[] | null {
    const cached: number[] | null | undefined = memo.get(id);
    if (cached !== undefined) return cached;
    if (visiting.has(id)) return null;
    const element: IAutoMovieBuiltElement | undefined = byId.get(id);
    if (element === undefined) return null;
    visiting.add(id);
    const local: number[] = AutoMovieEngineMatrix4.compose(
      element.transform.translation,
      element.transform.rotation,
      element.transform.scale,
    );
    const parent: number[] | null =
      element.parent === null ? null : read(element.parent);
    visiting.delete(id);
    const world: number[] | null =
      element.parent === null
        ? local
        : parent === null
          ? null
          : AutoMovieEngineMatrix4.multiply(parent, local);
    memo.set(id, world);
    return world;
  }
  return read;
}
