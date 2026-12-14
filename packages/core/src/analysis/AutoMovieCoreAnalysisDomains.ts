/** Every analysis domain, in the order every report rolls up in. */
export const AutoMovieCoreAnalysisDomains: readonly ["daylight", "artificial-light", "thermal", "moisture", "air", "acoustic"] = [
  "daylight",
  "artificial-light",
  "thermal",
  "moisture",
  "air",
  "acoustic",
] as const;
