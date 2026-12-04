import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  prepareHumanObjectAffordance,
} from "../../internal/object-articulation/prepareHumanObjectAffordance";
import type { IHumanPerformancePropSnapshot } from "../material-contact/site/IHumanPerformancePropSnapshot";

/* One named site, with each sample sharing a single articulation state. */
export function prepareHumanPropSite(
  state: IAutoMovieMotionHumanPerformanceState.IPropState,
  frame: IAutoMovieMotionHumanPropReader["frame"],
  id: string,
  fallback?: (t: number) => IAutoMovieRigidTransform,
): (
  t: number,
  sampled?: IHumanPerformancePropSnapshot,
  named?: IAutoMovieAffordance,
) => IAutoMovieRigidTransform {
  const { prop }: IAutoMovieMotionHumanPerformanceState.IPropState = state;
  const { subject }: IAutoMovieMotionHumanProp = prop;
  const siteOf: ReturnType<typeof prepareHumanObjectAffordance> =
    prepareHumanObjectAffordance(prop, id);
  const stated: IAutoMovieVector3 | undefined = prop.points[id]?.point;
  const moves: ReturnType<NonNullable<typeof prop.point>> | undefined =
    prop.point?.(id);
  const readsTravel: boolean =
    moves !== undefined ||
    prop.poseAt !== undefined ||
    siteOf.articulated !== undefined;
  return (t, sampled, named): IAutoMovieRigidTransform => {
    const world: IAutoMovieRigidTransform = sampled?.frame ?? frame(t);
    const travel: Readonly<Record<string, number>> | undefined =
      sampled?.traveled === true
        ? sampled.travel
        : readsTravel
          ? state.travel(t)
          : undefined;
    const written: Readonly<Record<string, number>> = travel ?? {};
    // A part the prop itself moves (a pedal on its crank, a stirrup on a
    // trotting horse) is where the prop places it, in the world, with the
    // articulations the performance has moved composed on it.
    const placed: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
      moves?.(t, written);
    if (placed !== undefined)
      return {
        position: placed.point,
        rotation: AutoMovieEngineQuaternion.normalize(
          placed.rotation ?? world.rotation,
        ),
      };
    const external: IAutoMovieMotionHumanProp.IPosed | undefined =
      sampled === undefined ? prop.poseAt?.(t, written) : undefined;
    const site: IAutoMovieAffordance | undefined =
      sampled !== undefined
        ? named
        : external?.affordances !== undefined
          ? siteOf.posed(external.affordances)
          : travel !== undefined && siteOf.articulated !== undefined
            ? siteOf.articulated(travel)
            : siteOf.rest;
    const translation: IAutoMovieVector3 | undefined =
      site?.frame.translation ??
      (external === undefined && sampled?.external !== true ? stated : undefined);
    if (translation === undefined) {
      if (fallback !== undefined) return fallback(t);
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "point",
        value: id,
        reason: `the prop ${subject} names no point ${id}`,
        fix: "name one of the prop's own points",
      });
    }
    const turn: IAutoMovieQuaternion = site?.frame.rotation ?? {
      x: 0,
      y: 0,
      z: 0,
      w: 1,
    };
    return {
      position: AutoMovieEngineVector3.add(
        world.position,
        AutoMovieEngineQuaternion.rotateVector(world.rotation, translation),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(world.rotation, turn),
      ),
    };
  };
}
