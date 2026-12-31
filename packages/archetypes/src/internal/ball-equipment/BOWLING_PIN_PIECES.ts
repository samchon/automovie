/** Consecutive turned pieces share their rim station. The head ends where each crown starts. */
export const BOWLING_PIN_PIECES = [
  { name: "foot", id: "foot", from: 0, to: 9, paint: "body" },
  { name: "lowerBand", id: "lower-band", from: 8, to: 10, paint: "bands" },
  { name: "neck", id: "neck", from: 9, to: 11, paint: "body" },
  { name: "upperBand", id: "upper-band", from: 10, to: 12, paint: "bands" },
  { name: "head", id: "head", from: 11, to: undefined, paint: "body" },
] as const;
