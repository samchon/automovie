import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { humanSkinDatumAttach } from "../../../internal/body-surface/skin-datum/humanSkinDatumAttach";
import { humanSkinDatumSkin } from "../../../internal/body-surface/skin-datum/humanSkinDatumSkin";

/**
 * The one rule for a datum that stands on a wall, and for the rigid child that hangs on it.
 *
 * A bone datum (a joint centre) is a point of its segment's frame and moves only with the chain. A skin datum (tragion, the point under
 * the breast's side where its band fans) stands on a wall at its own station: its offset from the wall's path point in that station's
 * section plane is scaled by the wall's directional tissue ratio there, `[a, b]` along the section's `u` and `v`, so it stays on the
 * scaled wall; its offset along the path is kept. A rigid child whose origin is a skin datum (the ear, whose origin is tragion) is
 * re-attached at the moved datum by rewriting its offset in its parent's frame, so the child's frame, every datum and path stored in it,
 * and its cutters follow the skin through the chain composer: skeleton and skin share one definition.
 */
export namespace AutoMovieHumanSkinDatum {
  /** A section frame of a wall's path: origin and the section plane's unit `u` and `v`, figure frame. */
  export interface IFrame {
    /** The path point, mm. */
    origin: readonly number[];
    /** The section plane's first axis. */
    u: readonly number[];
    /** The section plane's second axis. */
    v: readonly number[];
  }

  /** A wall: its path frame by station, a point's station on it, and its directional tissue ratio by station. */
  export interface IWall {
    /** The path frame at a station, mm. */
    at: (station: number) => IFrame;
    /** The path station of a point, mm. */
    station: (point: AutoMovieVector3Tuple) => number;
    /** The wall's depth and breadth ratios, along `u` and `v`, at a station. */
    ratio: (station: number) => readonly [number, number];
  }

  /**
   * A skin datum on a scaled wall: its in-plane offset from the path point at its own station scaled by the ratio there. A ratio of
   * exactly one returns the point itself.
   */
  export function skin(
    point: AutoMovieVector3Tuple,
    wall: IWall,
  ): AutoMovieVector3Tuple {
    return humanSkinDatumSkin(point, wall);
  }

  /**
   * The chain with the rigid child `joint` re-attached so its origin is `origin`, a point of the figure's frame: its offset becomes the
   * point in its parent's frame at `frames`; its rotation is kept. An origin equal to the child's own returns the given chain.
   */
  export function attach(
    chain: readonly IAutoMovieHumanSegmentJoint[],
    frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
    joint: string,
    origin: AutoMovieVector3Tuple,
  ): readonly IAutoMovieHumanSegmentJoint[] {
    return humanSkinDatumAttach(chain, frames, joint, origin);
  }
}
