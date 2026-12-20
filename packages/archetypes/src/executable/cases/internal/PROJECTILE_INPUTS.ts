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
