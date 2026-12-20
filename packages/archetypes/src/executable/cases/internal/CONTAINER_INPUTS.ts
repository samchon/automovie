/** Synthetic fixture inputs in metres and kilograms for bags and vessels. */
export const CONTAINER_INPUTS = {
  bag: {
    tote: {
      kind: "tote",
      width: 0.34,
      height: 0.32,
      depth: 0.16,
      handleDrop: 0.18,
      strapDrop: 0.58,
      handleDiameter: 0.025,
      mass: 0.6,
    },
    backpack: {
      kind: "backpack",
      width: 0.3,
      height: 0.42,
      depth: 0.18,
      handleDiameter: 0.025,
      mass: 0.45,
    },
    suitcase: {
      kind: "suitcase",
      handleDiameter: 0.028,
      mass: 3.6,
    },
    briefcase: {
      kind: "briefcase",
      width: 0.43,
      height: 0.37,
      depth: 0.11,
      handleDiameter: 0.028,
      mass: 2.6,
    },
    toolbox: {
      kind: "toolbox",
      handleDiameter: 0.028,
      mass: 1.5,
    },
    handbag: {
      kind: "handbag",
      handleDrop: 0.115,
      handleDiameter: 0.024,
      mass: 0.3,
    },
    duffel: {
      kind: "duffel",
      width: 0.635,
      height: 0.355,
      depth: 0.355,
      handleDiameter: 0.028,
      mass: 1.62,
    },
  },
  vessel: {
    bowl: { kind: "bowl" },
    ashtray: { kind: "ashtray" },
    saucepan: { kind: "saucepan", mass: 1.1 },
    stockpot: { kind: "stockpot", mass: 2.4 },
    vase: { kind: "vase", diameter: 0.155, mass: 1.2 },
  },
} as const;
