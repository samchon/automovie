import type {
  IAutoMovieMotionLoad,
  IAutoMovieMotionMoved,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** A load that nothing has taken. */
export function holdMovementLoad({
  entity,
  placement,
}: IAutoMovieMotionLoad): IAutoMovieMotionMoved.IBody {
  const root = (): IAutoMovieRigidTransform => ({
    position: { ...placement.position },
    rotation: { ...placement.rotation },
  });
  return {
    entity,
    start: -Infinity,
    end: Infinity,
    cycles: [],
    instants: [],
    root,
    rate: (): null => null,
    pose: (): IAutoMovieMotionPose => ({ root: root(), links: {}, travels: {} }),
  };
}
