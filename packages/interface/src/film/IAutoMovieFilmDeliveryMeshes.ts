import type { IAutoMovieTransform } from "../geometry";
import type { IAutoMovieImage, IAutoMovieMaterial } from "../material";
import type { IAutoMovieMesh } from "../model";

/**
 * Meshes at rest, whatever they show. A garment, a flag, a lamp and a rigged
 * body differ only in which of the optional fields they have.
 */
export interface IAutoMovieFilmDeliveryMeshes {
  readonly type: "meshes";
  /** Identity of the delivered object. */
  readonly id: string;
  /** @minItems 1 */
  readonly meshes: readonly IAutoMovieFilmDeliveryMeshes.IMesh[];
  /** Rest frames that hold meshes and skins, in any order. Omitted, none. */
  readonly frames?: readonly IAutoMovieFilmDeliveryMeshes.IFrame[];
  /** Images that the materials name. One that is left out stays a name. */
  readonly images?: readonly IAutoMovieImage[];
}

export namespace IAutoMovieFilmDeliveryMeshes {
  /** One local rest frame. */
  export interface IFrame {
    /** Unique among the frames. */
    readonly id: string;
    /** Frame that holds this one. Omitted or null, the object itself. */
    readonly parent?: string | null;
    /** Relative to the parent, translation in metres. */
    readonly transform: IAutoMovieTransform;
  }

  /**
   * One mesh with what it carries.
   *
   * The joints of its skin are frames, bound where they rest. A skin over parts
   * names other meshes instead and declares its own binds. Morph targets keep
   * their deltas and drivers. A strain projection, a corrective network and a
   * contact correction need an evaluated pose, so a mesh with one is refused.
   */
  export interface IMesh {
    /** Unique among the meshes. */
    readonly id: string;
    readonly mesh: Readonly<IAutoMovieMesh>;
    /** Frame that holds the mesh. Omitted or null, the object itself. */
    readonly parent?: string | null;
    /** Relative to the parent. Omitted or null, identity. */
    readonly transform?: IAutoMovieTransform | null;
    /** Meshes may share one material by its id. Omitted or null, none. */
    readonly material?: IAutoMovieMaterial | null;
  }
}
