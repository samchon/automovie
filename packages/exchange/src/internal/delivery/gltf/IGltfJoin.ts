import type { IGltfAsset } from "./IGltfAsset";

/** One document of several shots. */
export interface IGltfJoin {
  /** The document. */
  readonly asset: IGltfAsset;

  /** For each shot, where an address of its own document stands in this one. */
  readonly places: readonly ((pointer: string) => string)[];

  /** Node above the roots of the first shot. Those of the others follow it. */
  readonly holder: number;

  /** Greatest distance of a written key from its second, and that second. */
  readonly drift: Readonly<Record<"seconds" | "at", number>>;
}
