import {
  AutoMovieEngineMotionChain,
  AutoMovieEngineRigidTransform,
  type IAutoMovieEngineMotionChainHinges,
  type IAutoMovieEngineMotionChainWaveSerpenoid,
  type IAutoMovieEngineMotionChainWaveTransverse,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Play a bending wave on an entity's chain of hinges at a fixed placement.
 *
 * The wave turns the root about the chain's head and each hinge between its
 * links (`AutoMovieEngineMotionChain.hinges`); the placement carries the
 * root's frame into the world. The plan holds its first and last poses
 * outside its window, each read once here.
 */
export function prepareChainWavePose<Link extends string>(
  entity: IAutoMovieEntity<Link>,
  hinges: readonly Link[],
  wave:
    | IAutoMovieEngineMotionChainWaveTransverse
    | IAutoMovieEngineMotionChainWaveSerpenoid,
  placement: IAutoMovieRigidTransform,
  start: number,
  end: number,
):
  | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionEntityPlan<Link>>
  | IAutoMovieEngineRefusal<
      IAutoMovieEngineMotionChainHinges.RefusalKind | "clock"
    > {
  if (!(end > start))
    return {
      success: false,
      type: "clock",
      axis: "end",
      value: end,
      feasible: null,
      fix: "End the wave after it starts.",
    };
  const bound:
    | IAutoMovieMotionPreparationSuccess<
        IAutoMovieEngineMotionChainHinges.IPrepared<Link>
      >
    | IAutoMovieEngineRefusal<IAutoMovieEngineMotionChainHinges.RefusalKind> =
    AutoMovieEngineMotionChain.hinges({ rig: entity.rig, hinges, wave });
  if (!bound.success) return bound;
  const chain: IAutoMovieEngineMotionChainHinges.IPrepared<Link> = bound.value;
  const place: (local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(placement);
  function poseAt(t: number): IAutoMovieMotionPose<Link> {
    const read: IAutoMovieEngineMotionChainHinges.IPose<Link> = chain.at(t);
    return { root: place(read.root), links: {}, travels: read.travels };
  }
  const opening: IAutoMovieMotionPose<Link> = poseAt(start);
  const closing: IAutoMovieMotionPose<Link> = poseAt(end);
  return {
    success: true,
    value: {
      entity,
      start,
      end,
      cycles: [],
      instants: [],
      pose: (t: number): IAutoMovieMotionPose<Link> =>
        t <= start ? copy(opening) : t >= end ? copy(closing) : poseAt(t),
      rate: (): null => null,
    },
  };

  function copy(pose: IAutoMovieMotionPose<Link>): IAutoMovieMotionPose<Link> {
    return {
      root: {
        position: { ...pose.root.position },
        rotation: { ...pose.root.rotation },
      },
      links: {},
      travels: { ...pose.travels },
    };
  }
}
