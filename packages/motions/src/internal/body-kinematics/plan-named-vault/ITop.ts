import type { IExtent as ICrossingSurfaceExtent } from "../../terrain/crossing-surface/IExtent";

/**
 * The top's near edge and height above the entering floor.
 */
export type ITop = Pick<ICrossingSurfaceExtent, "near" | "height">;
