import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";

import type { IPartProducts } from "./IPartProducts";
import { readPartProducts } from "./readPartProducts";

/**
 * How a declaration treats a wrong value: it must return, keep every piece and name that it has
 * for a right one, and leave the engine a finding to tell.
 */
export function listValueFaults(
  compiler: AutoMovieCompiler,
  make: (value: number) => IAutoMoviePart | IAutoMoviePartUse,
  right: number,
  wrong: number,
): readonly string[] {
  const before = readPartProducts(compiler, make(right));
  let part: IAutoMoviePart | IAutoMoviePartUse;
  try {
    part = make(wrong);
  } catch (error) {
    return [`throws ${String(error)}`];
  }
  const after = readPartProducts(compiler, part);
  const names = ({ solids, sites, controls, looks, yields }: IPartProducts) => [
    ...Object.keys(solids ?? {}).map((name) => `solid ${name}`),
    ...(sites ?? []).map(({ id }) => `site ${id}`),
    ...Object.keys(controls ?? {}).map((name) => `control ${name}`),
    ...Object.keys(looks ?? {}).map((name) => `drawing ${name}`),
    ...Object.keys(yields ?? {}).map((name) => `soft part ${name}`),
  ];
  const kept = new Set(names(after));
  const told = after.errors.length + after.warnings.length;
  return [
    ...names(before).filter((name) => !kept.has(name)).map((name) => `lacks ${name}`),
    ...(told > before.errors.length + before.warnings.length ? [] : ["tells nothing"]),
  ];
}
