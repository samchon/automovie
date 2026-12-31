import type { ISurfaceForm } from "./ISurfaceForm";
import type { SurfaceDriftRow } from "./SurfaceDriftRow";

/** How the place of touch and the normal follow the motion of B against A, in the plane of touch. */
export interface ISurfaceDriftMap {
  /** The shape of A and that of B at the place. */
  readonly forms: readonly [ISurfaceForm, ISurfaceForm];
  /** Speed of the place over A. */
  readonly place: readonly [SurfaceDriftRow, SurfaceDriftRow];
  /** Rate of the normal against A. */
  readonly turn: readonly [SurfaceDriftRow, SurfaceDriftRow];
  /** The place itself, metres from where the gap was read. */
  readonly middle: readonly [number, number];
  /** Half extents of the shared part, metres. */
  readonly extents: readonly (readonly [number, number])[];
  /** Whether two lines alongside each other share it. */
  readonly crossed: boolean;
  /** Radians by which the normal may be off. */
  readonly doubt: number;
  /** Metres a second by which {@link place} may be off for each metre a second of the motion. */
  readonly error: number;
  /** Metres that stand for one radian in that bound. */
  readonly size: number;
}
