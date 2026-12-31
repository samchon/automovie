/** Armour museum piece dimensions (metres, kilograms) and default leather colour. */
export const ARMOUR_LEATHER_COLOR = "#4a3324";

export const ARMOUR_MODELS_DATA = {
  openHelmet: {
    met26453: { height: 0.241, width: 0.286, depth: 0.337, mass: 2.984 },
    met25388: { height: 0.267, width: 0.235, depth: 0.3937, mass: 2.769 },
  },
  closedHelmet: {
    met23232: { height: 0.292, width: 0.216, depth: 0.286, mass: 2.749 },
    met26508: { height: 0.298, width: 0.222, depth: 0.337, mass: 2.656 },
  },
  brimmedHelmet: {
    met26512: { height: 0.27, width: 0.2381, depth: 0.343, mass: 1.449 },
    met21972: { height: 0.254, width: 0.232, depth: 0.335, mass: 1.701 },
  },
  cuirass: {
    met22359: { height: 0.362, width: 0.305, depth: null, mass: 4.536 },
    met23084: { height: 0.375, width: 0.375, depth: 0.195, mass: 3.112 + 2.34 },
  },
  mail: {
    met34324: { height: 0.915, width: 1.43, depth: null, mass: 9.0719 },
    met22415: { height: 0.84, width: 1.32, depth: null, mass: 9.869 },
    met633538: { height: 0.864, width: 1.448, depth: null, mass: 7.5206 },
    met27635: { height: 0.81, width: 1.37, depth: null, mass: 5.562 },
  },
  gauntlet: {
    met23255: { height: 0.294, width: 0.146, depth: 0.159, mass: 0.7938 },
    met23256: { height: 0.21, width: 0.127, depth: 0.124, mass: 0.3005 },
    met23199: { height: 0.267, width: 0.127, depth: 0.111, mass: 0.5812 },
  },
  vambrace: {
    met24896: { height: 0.21, width: 0.114, depth: 0.089, mass: 0.351 },
    met35850: { height: 0.461, width: 0.168, depth: 0.132, mass: 1.089 },
  },
  greave: {
    met22970: { height: 0.353, width: 0.127, depth: 0.114, mass: 0.669 },
    met22276: { height: 0.383, width: 0.117, depth: 0.143, mass: 0.854 },
  },
} as const;
