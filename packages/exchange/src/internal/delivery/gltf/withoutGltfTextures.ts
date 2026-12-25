/** A part of a material without the entries that read one of the given textures. */
export function withoutGltfTextures<T extends object>(
  record: T,
  textures: readonly number[],
): T {
  return Object.fromEntries(
    Object.entries(record).filter(([, value]): boolean =>
      !(value && typeof value === "object" && "index" in value && textures.includes(value.index as number))),
  ) as T;
}
