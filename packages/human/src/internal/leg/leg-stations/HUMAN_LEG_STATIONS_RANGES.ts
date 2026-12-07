/**
 * The leg joints' flexion ranges in degrees, the pose channels'
 * `legs.<side>.*` rows (sourced in `docs/anatomy/joint-range.md`), which
 * generation may not import.
 */
export const HUMAN_LEG_STATIONS_RANGES: Readonly<
  Record<
    "ankle.dorsiflexion" | "knee.flexion" | "hip.flexion",
    readonly [number, number]
  >
> = {
  "ankle.dorsiflexion": [-58.35, 13.25],
  "knee.flexion": [-1.3, 139.8],
  "hip.flexion": [-17.75, 132.1],
};
