import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { QuadrupedScapula } from "../quadruped-anatomy/QuadrupedScapula";

/*
 * Shared rig pose inputs and independently owned results for quadrupeds.
 */
export namespace QuadrupedPosePlan {
  /** Generic joint coordinates, degrees, with null meaning neutral. */
  export type Rotation = Pick<
    IAutoMovieJointPose,
    "flexion" | "abduction" | "twist"
  >;

  /*
   * The existing axial bones whose carriage is independent of the solved limbs.
   */
  export type Axial = Extract<
    AutoMovieArchetypeQuadrupedBody.Bone,
    "trunk" | "hindquarters" | "neck" | "head" | "tail" | QuadrupedScapula.Bone
  >;

  /** A target for an axial bar: an authored world orientation. */
  export interface IRotationGoal {
    /** Selects an orientation target. */
    kind: "rotation";

    /** The bar's world orientation, a unit quaternion. */
    rotation: IAutoMovieQuaternion;
  }

  /** A target for an axial bar: an authored nonzero world direction. */
  export interface IDirectionGoal {
    /** Selects a direction target. */
    kind: "direction";

    /** The direction the bar points in the world; nonzero. */
    direction: IAutoMovieVector3;
  }

  /*
   * One world orientation or nonzero direction target for an axial bar.
   */
  export type Goal = IRotationGoal | IDirectionGoal;

  /*
   * The authored axial goals, each axial bar's own or none.
   */
  export type Goals = Readonly<Partial<Record<Axial, Goal>>>;

  /*
   * The axial goals a caller builds up before handing them on.
   */
  export type MutableGoals = { -readonly [K in Axial]?: Goal };

  /*
   * Each limb's solved world joint points, the hoof endpoint last.
   */
  export type Limbs = Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
  >;

  /*
   * The current local coordinates and independently computed FK frames.
   */
  export interface IState {
    /*
     * Fresh local degree records, each at its bone's place in
     * AutoMovieArchetypeQuadrupedSkeleton.BONES; changing them cannot rewrite
     * prepared metadata.
     */
    joints: readonly (Rotation | undefined)[];

    /*
     * Fresh achieved world joint transforms, one per bone, placed alike.
     */
    frames: readonly (IAutoMovieTransform | undefined)[];
  }

  /*
   * One complete model emitted from the achieved state.
   */
  export interface ISample<
    Id extends string,
    Dimension extends string,
  > extends IState {
    /*
     * Posed model; root placement is already included.
     */
    animal: AutoMovieArchetype<Id, Dimension>;
  }

  /*
   * A prepared angle resolver shared by the public sampler and compatibility
   * adapter.
   */
  export type Lowering = (
    root?: IAutoMovieTransform,
    limbs?: Limbs,
    axial?: Goals,
  ) => IState;

  /*
   * A source snapshot, admitted rig and reusable generic FK reader.
   */
  export interface IPrepared<Id extends string, Dimension extends string> {
    /*
     * Preview current parent frames before limb IK; omitted inputs are neutral.
     */
    read(root?: IAutoMovieTransform, axial?: Goals): IState;

    /*
     * Measure exact lowest Y of all current parts except the sixteen limb bars.
     * Parameter frames: Complete current FK state from this prepared source.
     * Returns: Current world Y in metres, including tack, identifying
     * accessories and recomputed spans.
     * For incomplete/non-rigid frames or unsupported
     * solids; span-owner refusals propagate.
     */
    bodyFloor(frames: readonly (IAutoMovieTransform | undefined)[]): number;

    /*
     * Lower complete solved world chains and emit the model and contacts.
     */
    sample(
      limbs: Limbs,
      root?: IAutoMovieTransform,
      axial?: Goals,
    ): ISample<Id, Dimension>;
  }
}
