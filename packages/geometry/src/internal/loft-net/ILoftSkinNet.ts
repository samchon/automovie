/**
 * The mesh of a composition, written as places on its parts, so that the same triangles
 * fit other sizes of them. Stations stand on the scale of `ILoftSolidSketch.places`.
 */
export interface ILoftSkinNet {
  readonly indices: Uint32Array;
  /** Names of the parts, in the order of the composition. */
  readonly parts: readonly string[];
  /** Vertices with places. Any others are their reflections across x = 0, in the same order. */
  readonly count: number;
  /** Part that shapes each vertex, reflections as well. */
  readonly owners: Int32Array;
  /** Height of each vertex over the skin of its owner. */
  readonly heights: Float64Array;
  /** Where the parts near a vertex start in `near`, and where the last ones end. The owner is the first. */
  readonly starts: Uint32Array;
  readonly near: Int32Array;
  /**
   * Four numbers for each entry of `near`: station and turn on the part, the share that
   * its skin keeps in a join there, and one over the widest round that its folds allow.
   */
  readonly places: Float64Array;
  /** Faces that are thin in the mesh itself, by their numbers, and the mean ratio of each there. */
  readonly thin: { readonly faces: Uint32Array; readonly forms: Float64Array };
  readonly crossings: readonly ILoftSkinNet.ICrossing[];
}
export namespace ILoftSkinNet {
  /** A place between vertices of two or three owners. */
  export interface ICrossing {
    readonly vertices: readonly number[];
    /** Place on every owner, that on the smallest part first. */
    readonly on: readonly IPlaceOn[];
    /** The skins meet there. Otherwise the first part lies on the others. */
    readonly meets: boolean;
    /** The one of two parts that comes out of the other all the way round, or null for none. */
    readonly comes: IComing | null;
  }
  export interface IComing {
    /** Number of the part in `on`. */
    readonly which: 0 | 1;
    /** 1 where it comes out along its sketches, and -1 against them. */
    readonly ahead: 1 | -1;
    /** 1 where it shows outside of the other part, and -1 within it. */
    readonly side: 1 | -1;
  }
  export interface IPlaceOn {
    readonly part: number;
    readonly station: number;
    readonly turn: number;
  }
}
