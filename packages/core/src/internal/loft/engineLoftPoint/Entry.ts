import type { Pick } from "./Pick";

/** Hermite combination of two endpoints' cubic or quintic controls. */
export type Entry = (
  av: Pick,
  am: Pick,
  ac: readonly number[] | undefined,
  bv: Pick,
  bm: Pick,
  bc: readonly number[] | undefined,
) => Pick;
