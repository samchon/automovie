import type { AutoMovieAcousticMaterial } from "../material/AutoMovieAcousticMaterial";
import type { AutoMovieModelMaterial } from "../model/declaration/AutoMovieModelMaterial";

/** Exact surface observation. O3DE TerrainSystem.cpp:583–613 and TerrainSystemTest.cpp:362–414. */
export interface IAutoMovieEnvironmentGround {
  /** Selected layer, distinguishing storeys over the same XZ point. */
  readonly spaceId: string;

  /** Patch within that layer, including its boundary. */
  readonly surfaceId: string;

  /** World Y in metres. */
  readonly height: number;

  /** Vertical metres per metre along world +X. Null at a kink in X. */
  readonly risePerX: number | null;

  /** Vertical metres per metre along world +Z. Null at a kink in Z. */
  readonly risePerZ: number | null;

  /** Incident patch limits, including both derivatives at a crease. */
  readonly facets: readonly IAutoMovieEnvironmentGround.IFacet[];

  /** First eligible departure in film seconds, null if unrestricted. */
  readonly availableStart: number | null;

  /** Unidentified finishes have no inferred friction or impact sound. */
  readonly material: AutoMovieModelMaterial | null;
  /** Selected finish's acoustic class. Null if neither declared nor established. */
  readonly acoustic: AutoMovieAcousticMaterial | null;
}

/** Inputs to a prepared layer read. */
export namespace IAutoMovieEnvironmentGround {
  /** An unknown id has no answer. A point outside the layer or in a void returns null. */
  export interface IPoint {
    /** Compiled space id. */
    readonly spaceId: string;

    /**
     * Restrict to one patch.
     *
     * Otherwise take the topmost support. An authored
     * finish owns its rim over the substrate. Of several that share the height
     * and differ in material the first is taken, with a finding.
     */
    readonly surfaceId?: string;

    /** Finite world X in metres. */
    readonly x: number;

    /** Finite world Z in metres. */
    readonly z: number;

    /**
     * World Y in metres from which the ground is sought downward: the topmost
     * support at or below it answers. A thing under a deck, or a car on the lower
     * of two roads, states its own height, raised by the step that it can take.
     *
     * Absent, the topmost support of the layer answers.
     */
    readonly below?: number;
  }

  export interface IFacet {
    readonly surfaceId: string;
    readonly risePerX: number;
    readonly risePerZ: number;
  }
}
