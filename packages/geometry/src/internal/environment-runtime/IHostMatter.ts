import type {
  IAutoMoviePlanarRegion,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

/** One piece of solid matter (wall, deck slab, vault, tube or hillside) that an opening may cut (#8828). */
export interface IHostMatter {
  /** Stable identifier of this matter piece. */
  readonly id: string;
  readonly aliases?: readonly string[];
  readonly placements?: readonly string[];
  readonly holes?: readonly (readonly IAutoMovieVector2[])[];
  readonly owner?: string;
  readonly faceId?: string;
  readonly domains?: readonly IAutoMoviePlanarRegion[];
  readonly roomId?: string;
  /** Geometric kind of host matter. */
  readonly type: "wall" | "slab" | "vault" | "tube" | "hillside";
  /** Local-to-world frame whose +Z axis is the outward cut-through normal. */
  readonly frame: IAutoMovieRigidTransform;
  /** Thickness along local Z that a through cut must traverse, in metres. */
  readonly thickness: number;
  /** Optional 2D outline of the host in its local XY plane, in metres. */
  readonly outline?: readonly IAutoMovieVector2[];
  /** Optional curvature radius in metres for a vault or tube host. */
  readonly radius?: number;
  /** Optional world-space bounding box for spatial pruning against distant matter. */
  readonly bounds?: IAutoMovieWorldBounds;
}
