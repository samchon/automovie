/** Site measurements used only for the test installation of the plumbed fixtures. */
export const SANITARY_INPUTS = {
  washbasin: {
    kind: "washbasin", mass: 16, rim: 0.865, floorThickness: 0.015,
    tapDiameter: 0.04, spoutDiameter: 0.02, leverWidth: 0.015,
    leverHeight: 0.012, leverDepth: 0.09,
  },
  kitchenSink: {
    kind: "kitchenSink", mass: 45, floorThickness: 0.0015, worktop: 0.04,
    panel: 0.018, knee: 0.05, tapDiameter: 0.04, spoutDiameter: 0.02,
    leverWidth: 0.015, leverHeight: 0.012, leverDepth: 0.09,
  },
  toilet: {
    kind: "toilet", width: 0.37, mass: 38, ring: 0.025, lid: 0.02,
    openingWidth: 0.22, openingDepth: 0.29, wellDepth: 0.2, floorWidth: 0.12,
    floorDepth: 0.16, footWidth: 0.24, footDepth: 0.34,
  },
  bathtub: { kind: "bathtub", wellDepth: 0.28 },
  shower: {
    kind: "shower", threshold: 0.013, wallHeight: 2, wall: 0.05,
    seatThickness: 0.03, seatGap: 0.075, mass: 85, valveRadius: 0.03,
    valveProjection: 0.04, sprayHeight: 1.9, sprayReach: 0.15,
    headRadius: 0.06, headThickness: 0.03, armRadius: 0.01,
    drainRadius: 0.05, drainRise: 0.002,
  },
} as const;
