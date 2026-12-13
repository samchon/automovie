import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolveContactEvents,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareHumanColliderDistanceBody } from "../../collider-distance/prepareHumanColliderDistanceBody";
import { prepareReadHumanFrame } from "../../frame-composition/prepareReadHumanFrame";
import type { INearest } from "./INearest";
import type { IStriking } from "./IStriking";
import type { Measured } from "./Measured";
import { computeBodyReach } from "./computeBodyReach";
import { computeDistalReach } from "./computeDistalReach";
import { limbOf } from "./limbOf";
import { prepareBodyBounds } from "./prepareBodyBounds";
import { prepareBodySpeed } from "./prepareBodySpeed";
import { prepareStill } from "./prepareStill";
import { stopped } from "./stopped";

/**
 * A body's readers under stops. A body that shows no motion between two seconds
 * holds still there.
 *
 * The limb a weapon met may be striking too. Its capsule and the collider the
 * striker measured are two measures of that one limb, so the capsule nearest
 * the striker's axis stops with it.
 */
export function prepareMeasured(
  person: IAutoMovieMotionHumanSegment.IPerson,
  strikes: readonly IStriking[],
  byWeapon: ReadonlyMap<string, IStriking>,
): (stops: IAutoMovieResolveContactEvents.IStops) => Measured {
  const { body } = person.performer;
  const own: readonly IStriking[] = strikes.filter(
    (strike: IStriking): boolean => strike.person === person,
  );
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const segmentOf: ReturnType<typeof prepareHumanColliderDistanceBody> =
    prepareHumanColliderDistanceBody(body);
  const bodyReach: number = computeBodyReach(body);
  const distalReach: Float64Array = computeDistalReach(body);
  return (stops: IAutoMovieResolveContactEvents.IStops): Measured => {
    const segments: readonly IAutoMovieMotionHumanSegment[] = stopped(
      person,
      byWeapon,
      stops,
    );
    const frame: ReturnType<typeof prepareReadHumanFrame> =
      prepareReadHumanFrame({
        performer: person.performer,
        initial: person.initial,
        standing: person.standing,
        ready: person.ready,
        segments,
      });
    const still: (from: number, to: number) => boolean = prepareStill(
      person,
      segments,
    );
    const bounds: (
      from: number,
      to: number,
    ) => IAutoMovieResolveContactEvents.IBounds | undefined = prepareBodyBounds(
      person,
      segments,
      still,
      bodyReach,
    );
    const speedBound: IAutoMovieResolveContactEvents.Speed = prepareBodySpeed(
      person,
      segments,
      still,
      bodyReach,
      distalReach,
    );
    const free: readonly IStriking[] = own.filter(
      ({ swept }: IStriking): boolean =>
        !stops.some(
          ({ weapon }: IAutoMovieResolveContactEvents.IEvent): boolean =>
            weapon === swept.id,
        ),
    );
    function bones(t: number): IAutoMovieResolvedBones {
      return posed(frame(t).pose);
    }
    return {
      bounds,
      at: (t: number): IAutoMovieResolveContactEvents.IBodyFrame => {
        const read: ReturnType<typeof segmentOf> = segmentOf(bones(t));
        return {
          distance: (point: IAutoMovieVector3): number =>
            read(point, point).distance,
          axis: (
            a: IAutoMovieVector3,
            b: IAutoMovieVector3,
            taper?: readonly [number, number],
          ): number => read(a, b, taper).distance,
        };
      },
      distance: (point: IAutoMovieVector3, t: number): number =>
        segmentOf(bones(t))(point, point).distance,
      axis: (
        a: IAutoMovieVector3,
        b: IAutoMovieVector3,
        t: number,
        _stops: IAutoMovieResolveContactEvents.IStops,
        taper?: readonly [number, number],
      ): number => segmentOf(bones(t))(a, b, taper).distance,
      speed: (): IAutoMovieResolveContactEvents.Speed => speedBound,
      carried: (
        a: IAutoMovieVector3,
        b: IAutoMovieVector3,
        t: number,
      ): string | undefined => {
        const limb: AutoMovieHumanLimb | undefined = limbOf(
          segmentOf(bones(t))(a, b).bone,
        );
        if (limb === undefined) return undefined;
        return free
          .filter(
            (strike: IStriking): boolean =>
              strike.limb === limb &&
              strike.swept.start <= t &&
              t < strike.swept.end,
          )
          .reduce<INearest | undefined>(
            (
              best: INearest | undefined,
              { swept }: IStriking,
            ): INearest | undefined => {
              const frame: IAutoMovieResolveContactEvents.IWeaponFrame =
                swept.carried(t);
              const distance: number =
                AutoMovieEngineMath.segmentSegmentDistance(
                  a,
                  b,
                  frame.position,
                  frame.tail!,
                );
              return best === undefined || distance < best.distance
                ? { id: swept.id, distance }
                : best;
            },
            undefined,
          )?.id;
      },
    };
  };
}
