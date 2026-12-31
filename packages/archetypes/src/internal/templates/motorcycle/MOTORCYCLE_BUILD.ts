import type { IMotorcycleBuild } from "./IMotorcycleBuild";

export const MOTORCYCLE_BUILD: Readonly<IMotorcycleBuild> = {
  bodyDensity: 1000,
  footrest: { clear: 0.025, depth: 0.03 },
  lamps: {
    shell: [0.15, 0.12, 0.045],
    head: [0.14, 0.11, 0.01],
    tail: [0.12, 0.045, 0.02],
    indicator: [0.045, 0.035, 0.03],
    underShield: 0.15,
    underBar: 0.05,
    beam: { intensity: 12000, range: 60, cone: 30, full: 8 },
  },
};
