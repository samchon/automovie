/** Authored colors of strength machines, bars, ropes and bands, each of which its author may replace. */
export const STRENGTH_COLORS = {
  battleRope: {
    handles: "#3a3d42",
    rope: "#1f2124",
  },
  cableMachine: {
    frame: "#3a3d42",
    stack: "#55595f",
    handle: "#1d1f22",
    metal: "#b8bcc2",
    footplates: "#55595f",
    pads: "#1f2124",
  },
  curlBar: {
    bar: "#b8bcc2",
    sleeves: "#b8bcc2",
    discs: "#2c2f33",
  },
  floorSlider: {
    plate: "#d0452f",
    pad: "#26282b",
  },
  landmine: {
    arm: "#b8bcc2",
    base: "#2f3236",
  },
  legPress: {
    footPlate: "#55595f",
    pegs: "#b8bcc2",
    discs: "#2c2f33",
    frame: "#3a3d42",
    pads: "#1f2124",
  },
  leverMachine: {
    stack: "#55595f",
    frame: "#3a3d42",
    metal: "#b8bcc2",
    pads: "#1f2124",
  },
  resistanceBand: {
    band: "#1f2124",
    handles: "#2c2f33",
  },
  suspensionTrainer: {
    handles: "#1b1c1e",
    straps: "#26282b",
  },
  trapBar: {
    frame: "#2f3236",
    sleeves: "#b8bcc2",
    discs: "#2c2f33",
  },
  wristRoller: {
    bar: "#b8bcc2",
    grips: "#26282b",
    strap: "#26282b",
  },
} as const;
