import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

/**
 * The hand on a line from the acting shoulder to a target, where the arm is
 * stretched to a share of its length.
 *
 * `finger` turns +Y to the target for a fingertip, its pad down, as far beyond the arm
 * as the hand is long. `palm` turns +Z to the target for the `wrist` surface, the palm
 * up.
 *
 * @param side The arm.
 * @param target What is pointed at, its origin.
 * @param stretch The share of the arm's length from the shoulder to the wrist.
 * @returns Both frames, read live.
 */
export function pointedPlace(
  side: AutoMovieHumanSide,
  target: IAutoMovieMotionFrameTarget,
  stretch: number,
): Record<"finger" | "palm", IAutoMovieMotionFrameTarget> {
  const shoulder: IAutoMovieMotionFrameTarget = {
    type: "place",
    name: "shoulder",
    side,
  };
  // The chest's heading with +Z turned down, so that a pad or a line rolls level.
  const down: IAutoMovieMotionFrameTarget = {
    type: "proportional",
    of: { type: "link", link: "chest" },
    axes: "heading",
    facing: { z: { x: 0, y: -1, z: 0 }, y: { x: 0, y: 0, z: 1 } },
  };
  /**
   * @todo Waits for an aimed frame that takes the axis which points at the target. It
   *   replaces the quarter turn about +X here, which brings +Z onto the aimed +Y.
   */
  const line: IAutoMovieMotionFrameTarget = {
    type: "offset",
    of: { type: "aimed", at: shoulder, toward: target, roll: down },
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    },
  };
  const palm: IAutoMovieMotionFrameTarget = {
    type: "extended",
    of: line,
    limb: "arm",
    side,
    share: stretch,
  };
  const tip: IAutoMovieMotionFrameTarget = {
    type: "proportional",
    of: palm,
    axes: "of",
    z: { shares: { hand: stretch } },
  };
  return {
    palm,
    finger: { type: "aimed", at: tip, toward: target, roll: down },
  };
}
