/** The staging defaults for trials with no required pair clearance. */
export function trialSetting() {
  return {
    type: "staging" as const,
    tolerance: { distance: 0.005, angle: 1, time: 0.001 },
    gravity: { x: 0, y: -9.80665, z: 0 },
    clearance: null,
  };
}
