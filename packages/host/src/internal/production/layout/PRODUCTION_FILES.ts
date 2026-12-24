/** The names of the files that lie beside a published film or a capture. */
export const PRODUCTION_FILES = {
  /** A film's name before the suffix of its delivery. */
  film: "film",

  /** What a render drew, encoded and found, beside its film. */
  report: "render-report.json",

  /** What a capture or a control folder holds. */
  record: "record.json",

  /** The folder of control frames beside a film. */
  controls: "controls",

  /** The seal of a world root beside its capture record. */
  worldRoot: "world-root.json",
} as const;
