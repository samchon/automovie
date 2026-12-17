import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/domestic/AutoMovieArchetypeQuadrupedFooting";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { IEquineFlightClockAim } from "./IEquineFlightClockAim";
import { floorEquineFlightClock } from "./floorEquineFlightClock";

/**
 * Prepare a swing carried by the flying body. Keep its exact release and
 * touchdown in their own body frames, and the corresponding floor in world
 * space so the displayed hoof stays above it as the body turns.
 */
export function prepareSwingEquineFlightClock(
  aim: (
    state: AutoMovieArchetypeTrajectory.IState,
    amount: number,
  ) => IEquineFlightClockAim,
  lifted: AutoMovieArchetypeTrajectory.IState,
  landed: AutoMovieArchetypeTrajectory.IState,
): (
  current: AutoMovieArchetypeTrajectory.IState,
  along: number,
) => IEquineFlightClockAim {
  const opening: IEquineFlightClockAim = aim(lifted, 0);
  const closing: IEquineFlightClockAim = aim(landed, 1);
  const from: AutoMovieArchetypeQuadrupedFooting.ISurface =
    floorEquineFlightClock(opening);
  const to: AutoMovieArchetypeQuadrupedFooting.ISurface =
    floorEquineFlightClock(closing);
  const carriedAt: (along: number) => IAutoMovieVector3 =
    AutoMovieCoreVector3.prepareLerp(from.point, to.point);
  const groundAt: (along: number) => IAutoMovieVector3 =
    AutoMovieCoreVector3.prepareLerp(
      AutoMovieCoreVector3.add(
        lifted.placement.translation,
        AutoMovieCoreQuaternion.rotateVector(
          lifted.placement.rotation,
          from.point,
        ),
      ),
      AutoMovieCoreVector3.add(
        landed.placement.translation,
        AutoMovieCoreQuaternion.rotateVector(
          landed.placement.rotation,
          to.point,
        ),
      ),
    );
  const normalAt: (along: number) => IAutoMovieVector3 =
    AutoMovieCoreVector3.prepareLerp(
      AutoMovieCoreQuaternion.rotateVector(
        lifted.placement.rotation,
        from.normal,
      ),
      AutoMovieCoreQuaternion.rotateVector(
        landed.placement.rotation,
        to.normal,
      ),
    );
  const orientationAt: (along: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareSlerp(
      opening.orientation ?? AutoMovieCoreQuaternion.identity(),
      closing.orientation ?? AutoMovieCoreQuaternion.identity(),
    );
  const lateral: boolean = opening.x !== undefined && closing.x !== undefined;
  return (
    current: AutoMovieArchetypeTrajectory.IState,
    along: number,
  ): IEquineFlightClockAim => {
    const carried: IAutoMovieVector3 = carriedAt(along);
    const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
      current.placement.rotation,
    );
    const ground: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      inverse,
      AutoMovieCoreVector3.subtract(
        groundAt(along),
        current.placement.translation,
      ),
    );
    const normal: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreQuaternion.rotateVector(inverse, normalAt(along)),
    );
    const contact: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      carried,
      normal,
      Math.max(
        0,
        AutoMovieCoreVector3.dot(
          AutoMovieCoreVector3.subtract(ground, carried),
          normal,
        ),
      ),
    );
    return {
      ...(lateral ? { x: contact.x } : {}),
      z: contact.z,
      orientation: orientationAt(along),
      surface: { point: contact, normal },
    };
  };
}
