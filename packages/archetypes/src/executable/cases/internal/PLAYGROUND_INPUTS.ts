/** Authored test installations, metres and kilograms. */
export const PLAYGROUND_INPUTS = {
  seesaw: {
    pivot: 0.55, length: 3, mass: 36, beamMass: 32, beamWidth: 0.12, beamDepth: 0.08,
    postWidth: 0.2, seatWidth: 0.3, seatDepth: 0.3, seatThickness: 0.04,
    handleRise: 0.45, handleInset: 0.15, handleDiameter: 0.03, gripOffset: 0.12,
    gripLength: 0.1, groundWidth: 1,
  },
  roundabout: {
    height: 0.2, maximumHeight: 0.2, radius: 1.5, mass: 55, discMass: 235,
    spindleRadius: 0.06, deck: 0.03, inboard: 0.1, barHeight: 0.8,
    barDiameter: 0.03, gripLength: 0.2, apron: 1,
  },
} as const;
