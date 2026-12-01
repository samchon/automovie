import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieEngineMotionChainWavePeristaltic } from "./IAutoMovieEngineMotionChainWavePeristaltic";
import type { IAutoMovieEngineMotionChainWaveSerpenoid } from "./IAutoMovieEngineMotionChainWaveSerpenoid";
import type { IAutoMovieEngineMotionChainWaveTransverse } from "./IAutoMovieEngineMotionChainWaveTransverse";

/** A wave travelling along a chain of links. */
export type IAutoMovieEngineMotionChainWave =
  | IAutoMovieEngineMotionChainWaveTransverse
  | IAutoMovieEngineMotionChainWaveSerpenoid
  | IAutoMovieEngineMotionChainWavePeristaltic;

/** Companion types of {@link IAutoMovieEngineMotionChainWave}. */
export namespace IAutoMovieEngineMotionChainWave {
  /** What every wave states. */
  export interface IBase {
    /** The links' lengths, head to tail, metres, positive. */
    links: readonly number[];

    /** The wave's length along the chain, metres, positive. */
    wavelength: number;

    /** Waves a second, hertz; negative travels toward the head. */
    frequency: number;

    /** The head's phase at second 0, turns; 0 when absent. */
    phase?: number;
  }

  /** A wave prepared once, in the chain's own frame: +Z ahead, head at origin. */
  export interface IPrepared {
    /** The wave's speed along the chain, metres per second. */
    speed: number;

    /** The chain's advance per wave period, metres, ahead positive. */
    advance: number;

    /** Each link's frame at a film second, its leading point and +Z ahead. */
    at: (seconds: number) => IAutoMovieRigidTransform[];

    /** Each link's length at a film second over its rest length. */
    stretch: (seconds: number) => number[];

    /** Each link's leading point's velocity, metres per second. */
    rate: (seconds: number) => IAutoMovieVector3[];
  }

  /** Why a wave is refused. */
  export type RefusalKind = "links" | "wavelength" | "amplitude" | "plane";
}
