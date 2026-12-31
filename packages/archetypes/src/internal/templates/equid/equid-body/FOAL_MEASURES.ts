import type { AutoMovieArchetypeFoal } from "../../../../templates/animals/AutoMovieArchetypeFoal";

/**
 * Mean sizes and weights of male foals at birth and one, two and three months
 * after it: Semina Ciências Agrárias 47(1), 2026, Table 6
 * (https://ojs.uel.br/revistas/uel/index.php/semagrarias/article/download/52486/53369/305878#page=12).
 * A month of the table stands here as thirty days.
 */
export const FOAL_MEASURES: readonly AutoMovieArchetypeFoal.IMeasure[] = [
  { age: 0, withersHeight: 0.9235, girth: 0.7504, mass: 34.31 },
  { age: 30, withersHeight: 1.0642, girth: 1.0121, mass: 85.83 },
  { age: 60, withersHeight: 1.1006, girth: 1.0754, mass: 103.27 },
  { age: 90, withersHeight: 1.1433, girth: 1.1475, mass: 120 },
];
