/**
 * Existing toe construction inputs are shared by runtime rows and their joint types.
 */
export const HUMAN_POSE_TOE_CHANNELS = [
  ["second", 2],
  ["third", 3],
  ["fourth", 4],
  ["fifth", 5],
] as const satisfies readonly (readonly [string, number])[];
