/** Contact and frame measurements for the test installations, in metres. */
const FRAME = {
  seatWidth: 0.3,
  seatDepth: 0.35,
  gripDiameter: 0.022225,
  forkRise: 0.2,
  forkBack: 0.3,
} as const;

export const MOTORCYCLE_INPUTS = {
  motorcycle: { ...FRAME, kind: "motorcycle", pegRadius: 0.012, footrestHeight: 0.34 },
  scooter: { ...FRAME, kind: "scooter", model: "pcx125", footrestHeight: 0.275 },
} as const;
