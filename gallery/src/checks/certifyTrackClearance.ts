import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerTrackClearance,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { SceneTrack } from "../scenes/SceneTrack";
import { canonicalBoneOf, storedFigureToWorld } from "./readStoredFigure";

/**
 * Certify that a decoded figure's colliders keep clear of fixed obstacles over
 * every interval between its stored keys through `compiler.motion.audit.certifyTrackClearance`.
 */
export namespace certifyTrackClearance {
  /** A fixed solid the figure must keep clear of. */
  export type IObstacle = IAutoMovieCompilerTrackClearance.IObstacle;

  /** What one certification reads. */
  export interface IInput {
    /** The decoded track. */
    track: SceneTrack.ITrack;

    /** The figure's group in the track. */
    group: number;

    /** The figure's collider segments at rest. */
    segments: readonly IAutoMovieMotionHumanColliders.ISegment[];

    /** Unused legacy placement hook retained for caller compatibility. */
    place?: (bones: IAutoMovieResolvedBones) => readonly IAutoMovieMotionHumanColliders.IPlaced[];

    /** The fixed solids. */
    obstacles: readonly IObstacle[];

    /** Depth a collider may press into an obstacle, metres. */
    allowance: number;

    /** First film second read, zero when absent. */
    from?: number;

    /** Last film second read, the track's end when absent. */
    to?: number;

    /** Finest split of one key interval, a power of two; 64 when absent. */
    finest?: number;
  }

  /** One sampled distance between a collider bone and an obstacle. */
  export type IWitness = IAutoMovieCompilerTrackClearance.IWitness;

  /** An interval neither cleared nor refuted at the finest split. */
  export type IUncertified = IAutoMovieCompilerTrackClearance.IUncertified;

  /** What the certification found. */
  export type IResult = IAutoMovieCompilerTrackClearance.IReport;

  /**
   * Certify one figure against fixed obstacles via the compiler's track-clearance service.
   *
   * @param input The track, figure and obstacles.
   * @param compiler Optional compiler session to reuse.
   * @returns The intervals refuted or left uncertified, and the least distance.
   */
  export function certify(input: IInput, compiler?: AutoMovieCompiler): IResult {
    const owned = compiler === undefined;
    const session: AutoMovieCompiler = compiler ?? new AutoMovieCompiler();
    try {
      const result = session.motion.audit.certifyTrackClearance({
        track: input.track,
        group: input.group,
        segments: input.segments,
        obstacles: input.obstacles,
        allowance: input.allowance,
        ...(input.from === undefined ? {} : { from: input.from }),
        ...(input.to === undefined ? {} : { to: input.to }),
        ...(input.finest === undefined ? {} : { finest: input.finest }),
      });
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return result.value;
    } finally {
      if (owned) session.close();
    }
  }

  /**
   * Resolve one decoded pose of a figure group to rig bones in world space.
   *
   * @param placements The group's decoded placements, as the display stores them.
   * @returns Bones by their rig index; joints the rig lacks are left out.
   */
  export function resolve(placements: readonly SceneTrack.IPlacement[]): IAutoMovieResolvedBone[] {
    const bones: IAutoMovieResolvedBone[] = [];
    for (const placement of placements) {
      const bone: AutoMovieHumanoidBone | undefined = canonicalBoneOf(placement.bone);
      if (bone === undefined) continue;
      const { position, rotation }: IAutoMovieRigidTransform = storedFigureToWorld(placement);
      bones[AutoMovieGeometryBoneIndex[bone]] = {
        bone,
        localRotation: { x: 0, y: 0, z: 0, w: 1 },
        worldPosition: position,
        worldRotation: rotation,
      };
    }
    return bones;
  }
}
