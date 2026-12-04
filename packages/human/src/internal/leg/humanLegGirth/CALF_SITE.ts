import { SHANK } from "./SHANK";

export const CALF_SITE: number = SHANK.find(
  (row: readonly [number, number]): boolean => row[1] === 1,
)![0];
