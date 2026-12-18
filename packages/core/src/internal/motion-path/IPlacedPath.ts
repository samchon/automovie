import type { IPlacedLeaf } from "./IPlacedLeaf";
import type { IPathBake as IBakeMotionPathPathBake } from "./bake-motion-path/IPathBake";
import type { IPathCubic as ICatmullRomSegmentPathCubic } from "./catmull-rom-segment/IPathCubic";

/** An admitted path, cut into leaves that carry their frames and their tilt. */
export interface IPlacedPath {
  /** Whether the path closes on itself. */
  closed: boolean;

  /** Its cubics, one between each two points. */
  segments: readonly ICatmullRomSegmentPathCubic[];

  /** The cubics cut by arc length. */
  bake: IBakeMotionPathPathBake;

  /** The leaves with their readers. */
  placed: readonly IPlacedLeaf[];

  /** The stated turn about the tangent at both ends of each segment, degrees. */
  tilts: readonly (readonly [number, number])[];

  /** The turn that closes the frame, degrees per metre. */
  twistPerMetre: number;
}
