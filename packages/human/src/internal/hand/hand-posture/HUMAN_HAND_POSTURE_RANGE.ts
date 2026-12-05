import type { IAutoMovieHumanHandPosture } from "@automovie/interface";

/** Flexion ranges, degrees, AAOS (`docs/anatomy/joint-range.md`): finger MCP, finger PIP, thumb MCP, thumb IP. */
export const HUMAN_HAND_POSTURE_RANGE: IAutoMovieHumanHandPosture.IRange = {
  fingerMcp: 80,
  fingerPip: 90,
  thumbMcp: 50,
  thumbIp: 80,
};
