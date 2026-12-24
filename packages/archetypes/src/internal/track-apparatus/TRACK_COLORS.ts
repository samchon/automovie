/** Authored colors of track and race equipment, each of which its author may replace. */
export const TRACK_COLORS = {
  highJump: {
    upright: "#d8d2c4",
    bar: "#e8c547",
    end: "#2c2f33",
    box: "#4a4d52",
  },
  hurdle: {
    foot: "#2c2f33",
    upright: "#8a8d91",
    weight: "#3b3f45",
    bar: "#f2f2f2",
  },
  jumpPit: { board: "#f2f2ee", sand: "#d8c08a" },
  raceRail: { rail: "#f4f4f4" },
  startingBlock: {
    rail: "#8a8d91",
    fitting: "#5b5f64",
    plate: "#2c2f33",
    cover: "#a3342b",
  },
  startingGate: { frame: "#d8d8d8", door: "#c8102e", partition: "#2f6b3a" },
} as const;
