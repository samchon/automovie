import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import type { HumanSurfaceReader } from "./HumanSurfaceReader";

/**
 * Hold at most one successful neutral mesh. Worker messages carry fresh
 * records, so compare the captured data, including signed zero and absent
 * fields. A failed replacement leaves the previous surface available.
 */
export function prepareHumanSurfaceReader(realize: HumanSurfaceReader): HumanSurfaceReader {
  let previous: IAutoMovieHumanParameters | undefined;
  let mesh: IAutoMovieConstructionRealization.IMesh | undefined;
  let revision: number = 0;
  let published: number = 0;
  return (params: IAutoMovieHumanParameters): ReturnType<HumanSurfaceReader> => {
    const current: number = ++revision;
    const input: IAutoMovieHumanParameters = structuredClone({
      body: params.body,
      head: params.head,
      ...(Object.hasOwn(params, "extremities") ? { extremities: params.extremities } : {}),
    });
    if (mesh !== undefined && same(input, previous))
      return { success: true, value: copy(mesh) };
    const result: ReturnType<HumanSurfaceReader> = realize(input);
    if (!result.success || result.warnings !== undefined || current < published) return result;
    const value: IAutoMovieConstructionRealization.IMesh = copy(result.value);
    published = current;
    previous = input;
    mesh = result.value;
    return { success: true, value };
  };

  function copy(source: IAutoMovieConstructionRealization.IMesh): IAutoMovieConstructionRealization.IMesh {
    return {
      positions: source.positions.slice(),
      indices: source.indices.slice(),
      coordinates: source.coordinates.slice(),
      owners: source.owners.slice(),
    };
  }

  function same(a: unknown, b: unknown): boolean {
    if (Object.is(a, b)) return true;
    if (typeof a !== "object" || a === null || typeof b !== "object" || b === null)
      return false;
    if (Array.isArray(a)) {
      if (!Array.isArray(b) || a.length !== b.length) return false;
    } else if (Object.getPrototypeOf(a) !== Object.prototype || Object.getPrototypeOf(b) !== Object.prototype)
      return false;
    const keys: string[] = Object.keys(a);
    if (keys.length !== Object.keys(b).length) return false;
    return keys.every((key: string): boolean => Object.hasOwn(b, key) &&
      same((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]));
  }
}
