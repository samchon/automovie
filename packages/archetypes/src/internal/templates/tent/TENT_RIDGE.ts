/** The vertical separation giving one pole radius perpendicular to either slope. */
export const TENT_RIDGE = {
  units: {
    roofRun: "m",
    roofRise: "m",
    roofPitch: "degrees",
    poleRadius: "m",
    poleDrop: "m",
  },
  laws: {
    roofPitch: { type: "inclination", rise: "roofRise", run: "roofRun" },
    poleDrop: { type: "incline", projection: "poleRadius", angle: "roofPitch", axis: "along" },
  },
} as const;
