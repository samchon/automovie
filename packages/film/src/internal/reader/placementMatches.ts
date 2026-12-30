import { samePath } from "../staged/samePath";

interface IAddress {
  readonly path: readonly string[];
  readonly iterations: readonly number[];
}

export function placementMatches(
  placement: IAddress,
  source: IAddress,
): boolean {
  return samePath(source.path, placement.path) &&
    source.iterations.length === placement.iterations.length &&
    source.iterations.every((index, i): boolean => index === placement.iterations[i]);
}
