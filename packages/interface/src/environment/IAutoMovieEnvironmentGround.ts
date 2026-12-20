import type { AutoMovieModelMaterial } from "../model/declaration/AutoMovieModelMaterial";

/** Exact surface observation. O3DE TerrainSystem.cpp:583–613 and TerrainSystemTest.cpp:362–414. */
export interface IAutoMovieEnvironmentGround {
  /** Selected layer, distinguishing storeys over the same XZ point. */
  readonly spaceId: string;

  /** Patch within that layer, including its boundary. */
  readonly surfaceId: string;

  /** World Y in metres. */
  readonly height: number;

  /** Vertical metres per metre along world +X. */
  readonly risePerX: number;

  /** Vertical metres per metre along world +Z. */
  readonly risePerZ: number;

  /** Unidentified finishes have no inferred friction or impact sound. */
  readonly material: AutoMovieModelMaterial | null;
}

/** Inputs to a prepared layer read. */
export namespace IAutoMovieEnvironmentGround {
  /** An unknown id refuses. A point outside the layer or in a void returns null. */
  export interface IPoint {
    /** Compiled space id. */
    readonly spaceId: string;

    /** Restrict the read to one patch. Omission requires a unique support. */
    readonly surfaceId?: string;

    /** Finite world X in metres. */
    readonly x: number;

    /** Finite world Z in metres. */
    readonly z: number;
  }
}
