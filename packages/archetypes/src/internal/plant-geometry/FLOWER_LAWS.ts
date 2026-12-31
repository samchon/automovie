import { projected } from "../authored-measures/projected";

/** Height of the upper rim above the end of the stem at the stated tilt. */
export const FLOWER_LAWS = {
  radius: { operator: "*", left: 0.5, right: { dimension: "bloom" } },
  incline: { operator: "-", left: 90, right: { dimension: "tilt" } },
  rise: projected("radius", "incline"),
} as const;
