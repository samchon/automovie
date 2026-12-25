/** Authored colors of what stands on a street, which its author may replace. */
export const STREET_COLORS = {
  trafficCone: { cone: "#ff6a13", collar: "#f2f2f2", base: "#1d1d1d" },
  bollard: { shaft: "#e2b714" },
  hydrant: { body: "#c8102e", nut: "#8a8d91" },
  lampPost: { post: "#2f3236", luminaire: "#f4f1e0" },
  signPost: { post: "#9aa1a8", sign: "#c8102e" },
  jerseyBarrier: { block: "#b5b2aa" },
  crowdBarrier: { frame: "#a7abb0" },
} as const;
