import type { IPlane } from "./IPlane";

/**
 * Reads the ground under a world point given by its horizontal coordinates
 * `x` and `z`, in metres. A single-axle tow uses it to set its wheels on
 * sloped ground. The plane may slope along the tow's heading but not across
 * the axle.
 */
export type Ground = (x: number, z: number) => IPlane;
