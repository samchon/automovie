import type { ISeparationCore } from "../shape-separation/ISeparationCore";

/** A triangle as a convex solid without thickness, in a record that is filled again. */
export type ISurfaceGapTriangle = { -readonly [Key in keyof ISeparationCore]: ISeparationCore[Key] };
