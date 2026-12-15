import type { AutoMovieArchetypeObstacle } from "../../architecture/structure/AutoMovieArchetypeObstacle";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

/*
 * The draw and forward-facing ledge shared by ground obstacles with a
 * rectangular top.
 */
/**
 * The obstacle's seeded dimensions and its empty builder.
 */
export interface IObstacleDrawObstacle<Id extends string> {
  /**
   * A fresh builder with the drawn identity and physical material.
   */
  builder: AutoMovieArchetypeBuilder<
    Id,
    AutoMovieArchetypeObstacle.Dimension
  >;
  /**
   * Values in metres, kilograms or kilograms per metre.
   */
  d: Partial<Record<AutoMovieArchetypeObstacle.Dimension, number>>;
}
