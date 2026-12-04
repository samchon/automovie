import {
  AutoMovieEngineMotionChain,
  AutoMovieEngineMotionProfile,
  type IAutoMovieEngineMotionChainAlong,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionPose,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionProfile,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { AutoMovieMotionRail } from "../../../entity/AutoMovieMotionRail";
import { preparePose } from "./preparePose";
import { tripInstants } from "./tripInstants";
import { tripRange } from "./tripRange";

/**
 * Run a train or an articulated tram along a prepared track.
 *
 * The first car's leading point follows `run`. Each following car keeps
 * its authored arc distance behind it. The car's forward axis joins its
 * two track reference points. Its local `mount` locates the actual model
 * origin. Closed tracks wrap in either direction. The plan publishes
 * `depart` and `arrive`.
 *
 * Uses the path and chain kernels based on Godot `7c97c29`,
 * `scene/3d/path_3d.cpp` and `scene/3d/spline_ik_3d.cpp`.
 *
 * @param props The cars, track and head travel in metres.
 * @returns The consist plan, or a refusal for invalid consist spans, or
 *   for either end of the run falling outside `[consist length, path length]`
 *   on an open track. The chain reader throws if a car's reference points
 *   coincide at a sampled second.
 * @throws {Error} When the profile refuses the travel limits.
 */
export function train<Link extends string>(
  props: AutoMovieMotionRail.ITrain<Link>,
): IAutoMovieMotionPreparationSuccess<AutoMovieMotionRail.IConsist<Link>> | AutoMovieMotionRail.IRailRefusal {
  const { path, run, cars } = props;
  const motion: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare({ ...run, type: "jerk-limited" });
  const laid: ReturnType<typeof AutoMovieEngineMotionChain.alongCurve> =
    AutoMovieEngineMotionChain.alongCurve({
      path,
      links: cars.map(
        ({ entity, length, gap }): IAutoMovieEngineMotionChainAlong.ILink => ({
          link: entity.id,
          length,
          gap,
        }),
      ),
      head: (t: number): number => motion.at(t).value,
    });
  if (!laid.success) return laid;
  const refused: IAutoMovieEngineRefusal<"head"> | null =
    tripRange(props, laid.value.length);
  if (refused !== null) return refused;
  const entities: IAutoMovieEntity<Link>[] = cars.map(
    ({ entity }): IAutoMovieEntity<Link> => entity,
  );
  const places: ((frame: IAutoMovieRigidTransform) => IAutoMovieMotionPose<Link>)[] =
    cars.map(({ mount }) => preparePose<Link>(mount));
  const { start, end } = motion;
  const { at } = laid.value;
  return {
    success: true,
    value: {
      entities,
      start,
      end,
      instants: tripInstants(start, end),
      at: (t: number): IAutoMovieMotionPose<Link>[] =>
        at(t).map((frame, index) => places[index]!(frame)),
    },
  };
}
