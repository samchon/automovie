import type { IVector } from "./IVector.ts";

/** A caller supplies its own axis-angle constructor, in degrees. */
export type TurnBy = (
  axis: "x" | "y" | "z",
  degrees: number,
) => IVector & { readonly w: number };
