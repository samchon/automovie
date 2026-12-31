/** The stock colors and sizes of the socket wrench, metres and kilograms. */
export const LUG_WRENCH_DATA = {
  colors: {
    socket: "#8a939c",
    extension: "#a0a8b1",
    bar: "#455261",
  },
  reference: {
    fastenerHead: 0.023,
    fastenerRadius: 0.024,
    socketOuterRadius: 0.033,
    socketClearance: 0.001,
    socketBack: 0.008,
    extensionRadius: 0.011,
    barRadius: 0.013,
    barLength: 0.25,
    barStandoff: 0.045,
    gripPlace: 0.185,
    gripLength: 0.095,
    width: 0.19,
    pilotLength: 0.025,
    clampThickness: 0.011,
    mass: 1.5,
  },
} as const;
