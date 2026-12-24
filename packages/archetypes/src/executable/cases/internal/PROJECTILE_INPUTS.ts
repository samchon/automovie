/** Authored measurements for runtime projectile and arrow cases. */
export const PROJECTILE_INPUTS = {
  ball: { diameter: 0.0176, mass: 0.0324 },
  arrow: { model: "westminster" as const, pinch: 0.03, dragCoefficient: 1.5 },
  arrowAz472: { model: "az472" as const, diameter: 0.012, pinch: 0.03 },
  boltNmm11461: {
    model: "nmm11461" as const,
    headWidth: 0.014,
    mass: 0.068,
    pinch: 0.03,
  },
  arrowSpecimen: {
    sizes: "specimen" as const, length: 0.76, diameter: 0.008, mass: 0.026,
    head: 0.025, headWidth: 0.01, headMass: 0.007, pinch: 0.012,
    fletching: { length: 0.05, height: 0.012, place: 0.03, mass: 0.001 },
  },
  boltSpecimen: {
    sizes: "specimen" as const, length: 0.4, diameter: 0.012, mass: 0.07,
    head: 0.06, headWidth: 0.016, pinch: 0.02,
    fletching: { length: 0.12, height: 0.014, place: 0.04, mass: 0.002 },
  },
  boltMet33754: {
    model: "met33754" as const,
    diameter: 0.0136,
    pinch: 0.03,
  },
  roundShot: { model: "sixPounder" as const },
  grenade: { fuzeRadius: 0.015 },
  cartridge: { diameter: 0.0165 },
  stone: {},
} as const;
