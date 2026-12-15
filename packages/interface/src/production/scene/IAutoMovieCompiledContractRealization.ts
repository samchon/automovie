import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieCameraDepthPrecisionReport } from "../../scene/IAutoMovieCameraDepthPrecisionReport";
import type { IAutoMovieCompiledPredicateResult } from "./IAutoMovieCompiledPredicateResult";

/**
 * Measurements that grade one shot contract against its compiled scene and
 * motion. Failure records preserve missing measurements instead of treating
 * contract prose as execution evidence.
 */
export interface IAutoMovieCompiledContractRealization {
  /** Realization format. */
  version: 1;

  /** Exact compiled shot id. */
  shot: string;

  /** Opening-state outcomes sampled at time zero. */
  opening: Array<IAutoMovieCompiledContractRealization.IOpeningItem>;

  /** Closing-state outcomes sampled at the shot duration. */
  closing: Array<IAutoMovieCompiledContractRealization.IClosingItem>;

  /** Semantic event outcomes sampled inside their declared windows. */
  events: Array<IAutoMovieCompiledContractRealization.IEvent>;

  /** Camera required-bound projection checks at authoritative review times. */
  camera: Array<IAutoMovieCompiledContractRealization.ICameraItem>;

  /** Compiler-materialized formation summaries. */
  formations: Array<IAutoMovieCompiledContractRealization.IFormation>;
}

/** Named shapes of `IAutoMovieCompiledContractRealization`. */
export namespace IAutoMovieCompiledContractRealization {
  /** The `opening` of `IAutoMovieCompiledContractRealization`. */
  export interface IOpeningItem {
    /** Exact state id. */
    id: string;

    /** Compiler-owned predicate results. */
    predicates: IAutoMovieCompiledPredicateResult[];

    /** Whether every predicate passed. */
    passed: boolean;
  }

  /** The `closing` of `IAutoMovieCompiledContractRealization`. */
  export interface IClosingItem {
    /** Exact state id. */
    id: string;

    /** Compiler-owned predicate results. */
    predicates: IAutoMovieCompiledPredicateResult[];

    /** Whether every predicate passed. */
    passed: boolean;
  }

  /** The `events` of `IAutoMovieCompiledContractRealization`. */
  export interface IEvent {
    /** Exact event id. */
    id: string;

    /** Compiler-checked event sample time. */
    time: number;

    /** Compiler-owned predicate results. */
    predicates: IAutoMovieCompiledPredicateResult[];

    /** Whether timing and every predicate passed. */
    passed: boolean;
  }

  /** The `placement` of `camera` of `IAutoMovieCompiledContractRealization`. */
  export interface ICameraItemPlacement {
    /** Sampled camera origin in world space. */
    position: IAutoMovieVector3;

    /** Sampled camera orientation in world space. */
    rotation: IAutoMovieQuaternion;
  }

  /** The `formations` of `IAutoMovieCompiledContractRealization`. */
  export interface IFormation {
    /** Exact formation id. */
    id: string;

    /** Exact materialized slot count. */
    count: number;

    /** World-space minimum bound. */
    min: IAutoMovieVector3;

    /** World-space maximum bound. */
    max: IAutoMovieVector3;

    /**
     * Whether count and chunk coverage passed, plus promoted hero placement
     * when the grading call supplied nonnull production.
     */
    passed: boolean;
  }

  /** The `camera` of `IAutoMovieCompiledContractRealization`. */
  export interface ICameraItem {
    /** Shot-local sample time. */
    time: number;

    /**
     * World placement this sample measured, present only when the shot compiled
     * a camera move.
     *
     * A `frame` action solves the live camera's placement from the framing and
     * its subject, keeping the staged camera's bearing but replacing its
     * distance, so the staged `scene.cameras[i].transform` beside this record
     * is the solve's input rather than the placement that renders. Absent means
     * the two are the same camera and the staged transform is exact.
     */
    placement?: IAutoMovieCompiledContractRealization.ICameraItemPlacement;

    /** Required-range depth precision measured for this exact camera time. */
    depthPrecision: IAutoMovieCameraDepthPrecisionReport;

    /** Number of required subjects. */
    requiredSubjects: number;

    /** Number resolved in current compiled output. */
    resolvedSubjects: number;

    /** Number whose current bound intersects the clip range and frame. */
    readableSubjects: number;

    /** Whether every required current bound is readable at this sample. */
    passed: boolean;
  }
}
