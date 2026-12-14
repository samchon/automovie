import type {
  IAutoMovieCompiledInstanceSet,
  IAutoMovieExplicitInstanceTransform,
} from "@automovie/interface";

export function instanceAddressSlot(
  set: IAutoMovieCompiledInstanceSet,
  address: string,
): number | null {
  if (set.layout.kind === "explicit") {
    const slot: number = set.layout.transforms.findIndex(
      (transform: IAutoMovieExplicitInstanceTransform): boolean =>
        `instance:${set.id}:${transform.id}` === address,
    );
    return slot >= 0 && slot < set.count ? slot : null;
  }
  const prefix: string = `instance:${set.id}:slot:`;
  if (!address.startsWith(prefix)) return null;
  const suffix: string = address.slice(prefix.length);
  if (!/^\d{6}$/.test(suffix)) return null;
  const slot: number = Number(suffix);
  return slot < set.count ? slot : null;
}
