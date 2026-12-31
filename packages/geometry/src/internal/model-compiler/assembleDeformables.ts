import type { IAutoMovieModelYield } from "@automovie/interface";

import { setOwnProperty } from "../part-model/setOwnProperty";

/** Publish each physical support once in declaration order. A free sheet keeps its material. */
export function assembleDeformables(
  declarations: ReadonlyMap<string, IAutoMovieModelYield>,
  holdRemap: ReadonlyMap<string, string>,
): Readonly<Record<string, IAutoMovieModelYield>> {
  const compiledYields: Record<string, IAutoMovieModelYield> = {};
  for (const [partId, give] of declarations) {
    if (give.type === "squeeze") {
      setOwnProperty(compiledYields, partId, give);
    } else {
      const held: string[] = [];
      const seenHeld: Set<string> = new Set();
      for (const id of give.held) {
        const mapped: string = holdRemap.get(id) ?? id;
        if (!seenHeld.has(mapped)) {
          seenHeld.add(mapped);
          held.push(mapped);
        }
      }
      setOwnProperty(compiledYields, partId, { ...give, held });
    }
  }
  return compiledYields;
}
