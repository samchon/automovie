import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";

/**
 * A trunk-chart base surface and the bounded station and phase footprints of
 * local reliefs.
 */
export namespace IAutoMovieHumanTrunkReliefNet {
  /** An increasing station range on the trunk chart, mm. */
  export interface IStationRange {
    /** Lower station, mm. */
    start: number;

    /** Upper station, mm. */
    end: number;
  }

  /** An increasing phase range on the trunk chart, radians. */
  export interface IPhaseRange {
    /** Lower phase, radians. */
    start: number;

    /** Upper phase, radians. */
    end: number;
  }

  /** The apex place as fractions of the station and phase ranges. */
  export interface IApexPlace {
    /** Fraction of the station range, from its start. */
    station: number;

    /** Fraction of the phase range, from its start. */
    phase: number;
  }

  /** The lowest and highest station a window may reach, mm. */
  export interface IStationBounds {
    /** Lowest station, mm. */
    minimum: number;

    /** Highest station, mm. */
    maximum: number;
  }

  /**
   * The chart's base surface: the body point at a station and a phase, with the
   * stations its windows stay within, the chart's two shared ends.
   */
  export interface IBase {
    /**
     * The body point at a station and a phase.
     *
     * @param station Station on the trunk chart, mm.
     * @param phase Phase on the trunk chart, radians.
     * @returns World point, mm.
     */
    (station: number, phase: number): AutoMovieVector3Tuple;

    /** The lowest and highest station a window may reach, mm. */
    bounds?: IStationBounds;
  }

  /** Where the feature lies on the chart. */
  export interface IWindow {
    /** The footprint's station range, mm. */
    stations: IStationRange;

    /** The footprint's phase range, radians, increasing. */
    phases: IPhaseRange;

    /** The apex's place in the footprint as fractions of each range. */
    apex: IApexPlace;
  }
}
