import type { IAutoMovieCompilerGenerator } from "../../session";
import { GENERATOR_SOURCE } from "../records/GENERATOR_SOURCE";

/**
 * Keep late family installation on the same product list and version as declaration
 * admission. The session builds its kinds from this copy on first use, so every
 * value that a later change of the caller's object could reach is taken here.
 */
export function snapshotGenerator(
  source: IAutoMovieCompilerGenerator,
): IAutoMovieCompilerGenerator & { readonly [GENERATOR_SOURCE]: object } {
  const { version, products, rows, durability, staging, archives, install } = source;
  return {
    [GENERATOR_SOURCE]: source,
    ...(version !== undefined && { version }),
    products: Object.fromEntries(Object.entries(products).map(([name, names]) => [name, names?.slice()])),
    ...(archives && { archives: archives.slice() }),
    ...(rows && { rows: structuredClone(rows) }),
    ...(durability && { durability: { ...durability } }),
    ...(staging && {
      staging: Object.fromEntries(Object.entries(staging).map(
        ([name, readers]) => [name, readers && snapshotReaders(readers)],
      )),
    }),
    install: install.bind(source),
  };
}

function snapshotReaders(
  readers: IAutoMovieCompilerGenerator.IStaging,
): IAutoMovieCompilerGenerator.IStaging {
  const { rig, drawn, requiresDrawn, coverField, wearerField } = readers;
  return {
    ...(rig && { rig: rig.bind(readers) }),
    ...(drawn && { drawn: drawn.bind(readers) }),
    ...(requiresDrawn !== undefined && { requiresDrawn }),
    ...(coverField !== undefined && { coverField }),
    ...(wearerField !== undefined && { wearerField }),
  };
}
