/** Authored measurements for runtime holster, carrier, weapon-loop and weapon-rack cases. */
export const COSTUME_INPUTS = {
  holster: {
    depth: 0.14,
    width: 0.07,
    thickness: 0.04,
    loopThickness: 0.01,
    loopHeight: 0.06,
    loopWidth: 0.06,
    mass: 0.22,
  },
  scabbard: {
    thickness: 0.02,
    throat: 0.05,
    throatLip: 0.006,
    mass: 0.45,
  },
  sheath: {
    length: 0.34,
    width: 0.045,
    thickness: 0.016,
    throat: 0.04,
    throatLip: 0.006,
    mass: 0.1,
  },
  quiver: {
    length: 0.5,
    diameter: 0.09,
    slots: 12,
    mass: 0.65,
  },
  pouch: {
    slots: 20,
    flapThickness: 0.004,
    flapOpen: 150,
    mass: 0.45,
  },
  beltLoop: {
    length: 0.032,
    wall: 0.008,
    strap: 0.08,
    strapWidth: 0.04,
    mass: 0.085,
  },
  backLoop: {
    aperture: 0.08,
    length: 0.3,
    wall: 0.008,
    strap: 0.2,
    strapWidth: 0.04,
    mass: 0.35,
  },
  weaponRack: {
    post: 0.04,
    mass: 14,
  },
  weaponRackGladney: {
    base: 0.03,
    post: 0.04,
    mass: 14,
  },
} as const;
