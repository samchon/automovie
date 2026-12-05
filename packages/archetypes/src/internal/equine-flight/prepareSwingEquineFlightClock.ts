import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";

import type { IEquineFlightClockAim } from "./IEquineFlightClockAim";

/**
 * Prepare a swing carried by the flying body. Keep its exact release and
 * touchdown in their own body frames, and the corresponding floor in world
 * space so the displayed hoof stays above it as the body turns.
 */
export function prepareSwingEquineFlightClock(
  aim: (state: AutoMovieArchetypeTrajectory.IState, amount: number) => IEquineFlightClockAim,
  lifted: AutoMovieArchetypeTrajectory.IState,
  landed: AutoMovieArchetypeTrajectory.IState,
): (current: AutoMovieArchetypeTrajectory.IState, along: number) => IEquineFlightClockAim {
  const opening: IEquineFlightClockAim = aim(lifted, 0);
  const closing: IEquineFlightClockAim = aim(landed, 1);
  const from: AutoMovieArchetypeQuadrupedFooting.ISurface = floor(opening);
  const to: AutoMovieArchetypeQuadrupedFooting.ISurface = floor(closing);
  const carriedAt: (along: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from.point, to.point);
  const groundAt: (along: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(
      AutoMovieEngineVector3.add(
        lifted.placement.translation,
        AutoMovieEngineQuaternion.rotateVector(
          lifted.placement.rotation,
          from.point,
        ),
      ),
      AutoMovieEngineVector3.add(
        landed.placement.translation,
        AutoMovieEngineQuaternion.rotateVector(
          landed.placement.rotation,
          to.point,
        ),
      ),
    );
  const normalAt: (along: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(
      AutoMovieEngineQuaternion.rotateVector(
        lifted.placement.rotation,
        from.normal,
      ),
      AutoMovieEngineQuaternion.rotateVector(
        landed.placement.rotation,
        to.normal,
      ),
    );
  const orientationAt: (along: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(
      opening.orientation ?? AutoMovieEngineQuaternion.identity(),
      closing.orientation ?? AutoMovieEngineQuaternion.identity(),
    );
  const lateral: boolean = opening.x !== undefined && closing.x !== undefined;
  return (current: AutoMovieArchetypeTrajectory.IState, along: number): IEquineFlightClockAim => {
    const carried: IAutoMovieVector3 = carriedAt(along);
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      current.placement.rotation,
    );
    const ground: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(
        groundAt(along),
        current.placement.translation,
      ),
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(inverse, normalAt(along)),
    );
    const contact: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      carried,
      normal,
      Math.max(
        0,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(ground, carried),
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

/**
 * A goal's support plane: its own, else the model floor under it.
 */
function floor(end: IEquineFlightClockAim): AutoMovieArchetypeQuadrupedFooting.ISurface {
  return (
    end.surface ?? {
      point: { x: end.x ?? 0, y: 0, z: end.z },
      normal: { x: 0, y: 1, z: 0 },
    }
  );
}
