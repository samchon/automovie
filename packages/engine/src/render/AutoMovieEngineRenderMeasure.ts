import { measureInventoryFeeds } from "../internal/render-inventory/measureInventoryFeeds";
import { measureInventoryFilmStage } from "../internal/render-inventory/measureInventoryFilmStage";
import { measureInventoryPopulation } from "../internal/render-inventory/measureInventoryPopulation";
import { measureInventorySimulation } from "../internal/render-inventory/measureInventorySimulation";
import { measureRenderInventory } from "../internal/render-inventory/measureRenderInventory";
import { memoizeRenderModelCost } from "../internal/render-inventory/memoizeRenderModelCost";
import type { AutoMovieEngineRenderMeasureTypes } from "./AutoMovieEngineRenderMeasureTypes";
import type { IAutoMovieMeasureRenderInventory, IAutoMovieMeasureRenderPopulation, IAutoMovieMeasureRenderSimulation, IAutoMovieModel, IAutoMovieRenderInventory, IAutoMovieRenderModelCost, IAutoMovieRenderSubject } from "@automovie/interface";

/** Measure subjects and attribute the frame's render costs. */
export namespace AutoMovieEngineRenderMeasure {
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
  ): IAutoMovieRenderInventory {
    return measureRenderInventory(props);
  }

  /** Measure ground geometry, instance sets and formation draw bounds. */
  export function measureRenderPopulation(
    props: IAutoMovieMeasureRenderPopulation.IProps,
  ): IAutoMovieMeasureRenderPopulation.IResult {
    return measureInventoryPopulation(props);
  }

  /** Add declared effects, cloth, planting and fluid geometry to the inventory. */
  export function measureRenderSimulation(
    props: IAutoMovieMeasureRenderSimulation.IProps,
  ): IAutoMovieMeasureRenderSimulation.IResult {
    return measureInventorySimulation(props);
  }

  /** Measure surface-fed scene pass counts and resident target bytes. */
  export function measureAutoMovieRenderFeeds(
    subject: IAutoMovieRenderSubject,
  ): AutoMovieEngineRenderMeasureTypes.IFeedResult {
    return measureInventoryFeeds(subject);
  }

  /** Measure film-stage passes and target bytes for the supplied raster. */
  export function measureAutoMovieRenderFilmStage(
    props: AutoMovieEngineRenderMeasureTypes.IFilmStageProps,
  ): AutoMovieEngineRenderMeasureTypes.IFilmStageResult {
    return measureInventoryFilmStage(props);
  }
}
