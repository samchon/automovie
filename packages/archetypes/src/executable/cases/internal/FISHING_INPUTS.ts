/** Authored fishing props for a location with 2.4 m of rod clearance. */
export const FISHING_INPUTS = {
  rod: {
    location: { file: "src/executable/cases/internal/FISHING_INPUTS.ts", line: 3, column: 8 },
    length: 2.1, maximumLength: 2.4, mass: 0.4,
    gripDiameter: 0.025, retrieve: 0.75, crank: 0.05,
  },
  lure: {
    location: { file: "src/executable/cases/internal/FISHING_INPUTS.ts", line: 8, column: 9 },
    length: 0.04, thickness: 0.01, mass: 0.008,
  },
} as const;
