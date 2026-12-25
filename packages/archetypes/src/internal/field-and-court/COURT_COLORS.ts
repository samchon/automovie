/** Authored colors of court, field and pool equipment, each of which its author may replace. */
export const COURT_COLORS = {
  basketballHoop: {
    board: "#e8f1f5",
    ring: "#d9531e",
    net: "#f5f5f5",
    pole: "#4a4f55",
  },
  goalPocket: { stay: "#c9ccd0", net: "#f2f2f2" },
  poolEdge: {
    wall: "#d9dcd6",
    pedestal: "#e7e9ec",
    platform: "#3a6ea5",
    grip: "#b9bec4",
  },
  poolWater: { water: "#439dc6" },
  puttingGreen: { turf: "#3f8a3a", cup: "#e9e9e4" },
  tennisNet: { post: "#2e5d3a", tape: "#f7f7f7", net: "#1d1d1d" },
  volleyballNet: {
    post: "#d0d4d8",
    net: "#1d1d1d",
    band: "#f7f7f7",
    antenna: "#e53935",
  },
  waterPoloGoal: { frame: "#fbf9ef", net: "#d9dde0" },
} as const;
