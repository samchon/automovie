import type { IAutoMovieCompilerGenerator } from "../../session";
import { GENERATOR_SOURCE } from "../records/GENERATOR_SOURCE";

/** Keep late family installation on the same product list and version as declaration admission. */
export function snapshotGenerator(
  source: IAutoMovieCompilerGenerator,
): IAutoMovieCompilerGenerator & { readonly [GENERATOR_SOURCE]: object } {
  const { version, products, rows, durability, staging, archives, install } = source;
  return {
    [GENERATOR_SOURCE]: source,
    ...(version !== undefined && { version }),
    products: Object.fromEntries(Object.entries(products).map(([name, names]) => [name, names?.slice()])),
    ...(archives && { archives: archives.slice() }),
    ...(rows && { rows }),
    ...(durability && { durability }),
    ...(staging && { staging }),
    install: install.bind(source),
  };
}
