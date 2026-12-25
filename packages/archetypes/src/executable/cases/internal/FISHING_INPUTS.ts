/** Authored fishing props for a location with 2.4 m of rod clearance. */
export const FISHING_INPUTS = {
  rod: {
    length: 2.1, maximumLength: 2.4, mass: 0.4,
    gripDiameter: 0.025, retrieve: 0.75, crank: 0.05,
  },
  lure: {
    length: 0.04, thickness: 0.01, mass: 0.008,
  },
} as const;
