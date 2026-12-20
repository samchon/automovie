import type {
  IAutoMovieConstraintError,
  IAutoMovieMeasureRenderInventory,
  IAutoMovieMeasureRenderPopulation,
  IAutoMovieMeasureRenderSimulation,
  IAutoMovieModel,
  IAutoMovieRenderInventory,
  IAutoMovieRenderModelCost,
  IAutoMovieRenderSubject,
  IAutoMovieResult,
} from "@automovie/interface";

import { measureInventoryFeeds } from "../internal/render-inventory/measureInventoryFeeds";
import { measureInventoryFilmStage } from "../internal/render-inventory/measureInventoryFilmStage";
import { measureInventoryPopulation } from "../internal/render-inventory/measureInventoryPopulation";
import { measureInventorySimulation } from "../internal/render-inventory/measureInventorySimulation";
import { measureRenderInventory } from "../internal/render-inventory/measureRenderInventory";
import { AutoMovieGeometryRenderInventoryOperations as SharedRenderInventory } from "@automovie/geometry";
const memoizeRenderModelCost = SharedRenderInventory.memoizeRenderModelCost;
import type { AutoMovieCoreRenderMeasureTypes } from "./AutoMovieCoreRenderMeasureTypes";

/** Measure subjects and attribute the frame's render costs. */
export namespace AutoMovieCoreRenderMeasure {
  /** Measure realized geometry and memoize the cost by model id. */
  export function measure(
    model: IAutoMovieModel,
    cache: Map<string, IAutoMovieRenderModelCost>,
    tier?: "hero" | "near" | "far",
  ): IAutoMovieRenderModelCost {
    return memoizeRenderModelCost(model, cache, tier ?? null);
  }

  /** Measure and attribute the complete subject's render inventory. */
  export function measureAutoMovieRenderInventory(
    props: IAutoMovieMeasureRenderInventory.IProps,
  ): IAutoMovieResult<IAutoMovieRenderInventory, IAutoMovieConstraintError, IAutoMovieRenderInventory | null> {
    return measureRenderInventory(props);
  }

  /** Measure ground geometry, instance sets and formation draw bounds. */
  export function measureRenderPopulation(
    props: IAutoMovieMeasureRenderPopulation.IProps,
  ): IAutoMovieMeasureRenderPopulation.IResult {
    return measureInventoryPopulation(props);
  }

  /**
   * Add declared effects, cloth, planting and fluid geometry to the inventory.
   *
   * A bound fluid domain contributes its corner lattice and up to two triangles
   * for each nonsolid cell. The bound applies to any solved step.
   */
  export function measureRenderSimulation(
    props: IAutoMovieMeasureRenderSimulation.IProps,
  ): IAutoMovieMeasureRenderSimulation.IResult {
    return measureInventorySimulation(props);
  }

  /**
   * Measure the render targets and passes a subject's surface-graphic feed
   * layers commit the renderer to, as `prepareSurfaceGraphics` builds them.
   *
   * Every feed layer of every key owns one render target for the whole shot,
   * `pixels` high and `autoMovieSurfaceFeedWidth` wide, the rule `render`
   * allocates by, so each is one texture allocation of 8 bytes per pixel. A
   * shown feed redraws the scene once into its target, so a frame can add as
   * many scene passes as the feed layers shown at once: one key per track is in
   * force, so the bound is the largest feed count of any key, summed over the
   * tracks.
   *
   * A directly rendered film, `subject.film`, draws each feed through its
   * optics on a film response stage of the feed's own, so every feed layer also
   * holds that stage's targets at its raster
   * (`AutoMovieFilmPass.responseTargets`) and, when the scene carries a
   * medium, the stage's march target.
   *
   * The face size is the `surface` affordance the track names on the model its
   * node stages; it throws, naming the track, when that cannot be resolved.
   *
   * @param subject The subject whose surface graphics are measured.
   * @returns One row per track with feeds, in track order, and the totals.
   */
  export function measureAutoMovieRenderFeeds(
    subject: IAutoMovieRenderSubject,
  ): AutoMovieCoreRenderMeasureTypes.IFeedResult {
    return measureInventoryFeeds(subject);
  }

  /**
   * Measure what a directly rendered film's stage adds to one frame: the targets
   * and draws of every pass `AutoMovieFilmPass.plan` lists for
   * `subject.film` at the beauty pass's drawing buffer, `width × pixelRatio` by
   * `height × pixelRatio` pixels (the draw host's is twice the delivered raster
   * on each side). It adds nothing without `subject.film`.
   *
   * A scene pass is the opaque frame plus its shadow maps' depth passes, as the
   * feed passes count it, and a quad is one call of two triangles. The probe
   * bake's share of the scene is not known here, so each of its renders is
   * bounded by the whole scene. Targets and depth textures are runtime texture
   * allocations, a depth buffer adds only bytes, and the passes are `pass`
   * rows. Without `settings` the raster is unknown: both texture totals are
   * null with a `not-run` gap each, and so are the draw and triangle totals
   * when the film glares, since its pass count follows from the raster's
   * height.
   *
   * @param props The subject, the settings, the frame's opaque counts and
   *   shadow casters, and the row and gap sinks.
   * @returns What the stage adds to each total, null where it is unknown.
   */
  export function measureAutoMovieRenderFilmStage(
    props: AutoMovieCoreRenderMeasureTypes.IFilmStageProps,
  ): AutoMovieCoreRenderMeasureTypes.IFilmStageResult {
    return measureInventoryFilmStage(props);
  }
}
