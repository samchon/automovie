import type { IAutoMovieResolvedStatement } from "@automovie/interface";

/**
 * The fields of each kind of statement that some part of the engine reads.
 *
 * A path covers everything below it. What an author writes and what stands here under no path
 * has no effect, and the report names it. So a new field is told until its reader adds it
 * here, and a field whose reader goes has to leave this list with it.
 */
export const READ_FIELDS: Readonly<Record<IAutoMovieResolvedStatement["statement"]["type"], readonly string[]>> = {
  instant: ["at", "bounds"],
  base: ["body", "during", "keys", "root", "pace", "symmetry", "ramp", "correction"],
  relation: [
    "during", "a", "b", "meet", "hold", "lead", "load", "friction", "tolerance", "rank", "weight",
    "begin.over", "begin.clear", "begin.speed", "begin.speedTolerance", "begin.approach", "end.over", "end.clear", "end.speed",
  ],
  goal: [
    "when", "approach", "by", "roots", "required", "rank", "weight",
    "aim.in", "aim.frame", "aim.hold", "aim.velocity", "aim.turns", "aim.tolerance", "aim.speedTolerance", "aim.turnTolerance",
    "aim.measure", "aim.within",
  ],
  path: ["during", "course", "pace", "tolerance", "rank", "weight"],
  keys: ["body", "keys", "pace", "symmetry", "tolerance", "rank", "weight"],
  influence: ["when", "law"],
  addition: ["during", "on", "law", "size", "follows", "ramp"],
  manner: ["body", "during", "of", "values", "shift", "seed"],
  meeting: ["during", "a", "b", "law.margin", "law.depth", "law.rebound", "law.friction", "law.moves", "law.resists", "law.breaks"],
  replace: ["at", "ends", "begins"],
  lock: ["during", "coordinates", "while"],
  cut: ["during", "body"],
  shape: ["during", "body"],
  condition: ["when", "that", "required"],
};
