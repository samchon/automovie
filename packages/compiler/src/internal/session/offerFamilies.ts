import type { IAutoMovieCompilerFamilies } from "../../session";

/**
 * Give an object one member for each family. A family is opened when its member is first
 * read, and once.
 */
export function offerFamilies<Target extends object>(
  target: Target,
  names: readonly (keyof IAutoMovieCompilerFamilies)[],
  open: (name: keyof IAutoMovieCompilerFamilies) => object,
): Target & IAutoMovieCompilerFamilies {
  for (const name of names) {
    let opened: object | undefined;
    Object.defineProperty(target, name, {
      enumerable: true,
      get: (): object => (opened ??= open(name)),
    });
  }
  return target as Target & IAutoMovieCompilerFamilies;
}
