/** Site measurements used only for the bathroom test installation. */
export const SANITARY_INPUTS = {
  washbasin: {
    kind: "washbasin", mass: 16, floorThickness: 0.015,
    tapDiameter: 0.04, spoutDiameter: 0.02, leverWidth: 0.015,
    leverHeight: 0.012, leverDepth: 0.09,
  },
  toilet: {
    kind: "toilet", width: 0.37, mass: 38, ring: 0.025, lid: 0.02,
    openingWidth: 0.22, openingDepth: 0.29,
  },
  bathtub: { kind: "bathtub", wellDepth: 0.28 },
  shower: {
    kind: "shower", wallHeight: 2, wall: 0.05, seatThickness: 0.03,
    mass: 85, valveRadius: 0.03, valveProjection: 0.04,
  },
} as const;
