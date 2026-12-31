/** Authored colors of barbells, dumbbells, kettlebells, benches and racks, each of which its author may replace. */
export const LOAD_COLORS = {
  barbell: {
    shaft: "#b8bcc2",
    sleeves: "#b8bcc2",
    discs: "#2c2f33",
  },
  bench: {
    metal: "#b8bcc2",
    frame: "#3a3d42",
    pads: "#1f2124",
  },
  dumbbell: {
    handle: "#b8bcc2",
    heads: "#2c2f33",
  },
  kettlebell: {
    body: "#ecbe23",
    handle: "#b8bcc2",
  },
  rack: {
    frame: "#5a5f66",
    metal: "#b8bcc2",
  },
} as const;
