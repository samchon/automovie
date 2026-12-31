/** The same straight groove crosses the stump and its narrower crown. */
export const WICKET_GROOVE = {
  footRun: { type: "offset", distance: "diameter", perpendicular: "grooveWidth", sense: "positive" },
  topRun: { type: "offset", distance: "crown", perpendicular: "grooveWidth", sense: "positive" },
  grooveFoot: { type: "inclination", rise: "grooveWidth", run: "footRun" },
  grooveTop: { type: "inclination", rise: "grooveWidth", run: "topRun" },
} as const;
