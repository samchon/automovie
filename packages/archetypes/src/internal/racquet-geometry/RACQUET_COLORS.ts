/** Authored colors of racquet sports' equipment, each of which its author may replace. */
export const RACQUET_COLORS = {
  racket: {
    handle: "#2c2f33",
    throat: "#8a8d91",
    frame: "#364451",
    strings: "#c9ccd1",
    blade: "#c9a06a",
    frontRubber: "#b22222",
    backRubber: "#1c1c1e",
    core: "#383f4e",
  },
  shuttlecock: { cork: "#ead9b8", quill: "#e9e2d0", vane: "#f4f1e9" },
  tableTennisTable: {
    top: "#1d4f8f",
    net: "#24303c",
    band: "#f2f2f2",
    stand: "#2b2b2b",
  },
} as const;
