import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieInstanceSetDesign } from "../production/subject/IAutoMovieInstanceSetDesign";

/**
 * One compact population of repeated members standing in one logical space.
 *
 * A population pairs a logical-space id with the thing itself, as
 * {@link IAutoMovieBuiltSurface} does. It is a building fact with an owner, not
 * a world fact that overlaps a building. The set is held by value and lowered
 * to the production world as the same instance set. One placement law therefore
 * serves both the render and every building query, with no second record of the
 * world extent.
 */
export interface IAutoMovieBuiltPopulation {
  /**
   * The one logical space this population occupies.
   *
   * Exactly one, and the smallest declared space that contains the whole
   * population. A slate field covering an entire roof therefore names the
   * building's own space rather than the rooms beneath it. "What is in this
   * room" then excludes the slate above its ceiling. A field that runs through
   * two rooms is authored as two populations, one per room.
   *
   * Validation only checks that the id resolves, and the author chooses the
   * smallest containing space. Space queries trust the declared id and fold it
   * into every ancestor instead of testing member positions.
   */
  space: string;

  /**
   * Conservative occupied box of every selectable prototype, in model-local
   * metres before a slot's rotation, scale, and placement are applied.
   *
   * The set names model groups that the building record does not contain, so a
   * spatial query cannot measure their meshes. It measures this authored box
   * instead. It is one union for the default model and every weighted
   * prototype. The engine derives the world box from it and the set's placement
   * law. Changing an anchor, heading, spacing or scale needs no edit here.
   * Changing the default model or a weighted prototype does, because nothing
   * re-measures the models against this box.
   *
   * A collapsed axis and a point box are valid and describe flat or degenerate
   * geometry; only an inverted box is invalid.
   */
  prototypeBounds: IAutoMovieBuiltPopulation.IPrototypeBounds;

  /**
   * The compact set that places every member of this population; its `id` is
   * the population's identity, unique within the environment.
   *
   * Every layout except `along-route` may be used. A route is a
   * production-world fact this record cannot reach. A population whose members
   * follow a route belongs to the world, not a building space, and validation
   * refuses it.
   */
  set: IAutoMovieInstanceSetDesign;
}

/** Bounds shared by a population's prototypes. */
export namespace IAutoMovieBuiltPopulation {
  /**
   * Axis-aligned model-local box covering every selectable prototype.
   *
   * Each `min` component must not exceed the matching `max` component; equal
   * components describe flat or degenerate geometry.
   */
  export interface IPrototypeBounds {
    /** Inclusive model-local minimum corner, in metres. */
    min: IAutoMovieVector3;

    /** Inclusive model-local maximum corner, in metres. */
    max: IAutoMovieVector3;
  }
}
