import { AutoMovieEngineMotionRotorcraft } from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPose,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Place the kernel's body and ordered blade channels together on the film clock. */
export function bind<Link extends string>(
  entity: IAutoMovieEntity<Link>,
  offset: number,
  plan: AutoMovieEngineMotionRotorcraft.IPlan,
  links: readonly Link[],
): IAutoMovieResult.ISuccess<IAutoMovieMotionEntityPlan<Link>, never> {
  const { start, end, at, turns, instants } = plan;
  return {
    success: true,
    value: {
      entity,
      start: start + offset,
      end: end + offset,
      cycles: [],
      instants: instants.map(
        ({ label, time }): IAutoMovieMotionEntityPlan.IInstant => ({
          name: label,
          time: time + offset,
        }),
      ),
      pose: (t: number): IAutoMovieMotionPose<Link> => {
        const local: number = t - offset;
        const angles: number[] = turns(local);
        const travels: Partial<Record<Link, number>> = {};
        for (let index: number = 0; index < links.length; ++index)
          travels[links[index]!] = angles[index]!;
        return {
          root: at(local).transform,
          links: {},
          travels,
        };
      },
      root: (t: number): IAutoMovieRigidTransform => at(t - offset).transform,
      rate: (t: number): IAutoMovieMotionFrameSample => at(t - offset),
    },
  };
}
