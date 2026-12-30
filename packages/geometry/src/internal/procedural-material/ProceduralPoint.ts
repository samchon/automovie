import type { ProceduralProjection } from "./ProceduralProjection";

/** A sampling position, deferred when it needs a sheet transform. */
export type ProceduralPoint =
  | readonly [number, number, number]
  | (() => readonly [number, number, number] | ProceduralProjection);
