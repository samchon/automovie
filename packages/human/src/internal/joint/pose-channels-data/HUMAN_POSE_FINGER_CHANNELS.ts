/**
 * Existing finger construction inputs are shared by runtime rows and their joint types.
 */
export const HUMAN_POSE_FINGER_CHANNELS = [
  ["index", "Index"],
  ["middle", "Middle"],
  ["ring", "Ring"],
  ["little", "Little"],
] as const satisfies readonly (readonly [string, string])[];
