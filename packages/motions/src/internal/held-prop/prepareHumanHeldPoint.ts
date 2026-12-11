import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanHeld,
  IAutoMovieResult,
} from "@automovie/interface";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";


/**
 * One of the prop's contacts in the hand's grip frame.
 * Parameter held: The held prop.
 * Returns: The reader, from the affordance's id, of its point from the grip
 * socket, metres, and the unit direction its `+Y` runs, both in the hand bone's
 * axes.
 * An `affordance` refusal when the prop declares no
 * such contact, listing the ones it has.
 */
export function prepareHumanHeldPoint(
  held: IAutoMovieMotionHumanHeld.IHeld,
): (id: string) => IAutoMovieMotionHumanHeld.IPointResult {
  const point: ReturnType<typeof readHumanHeldPoint> = readHumanHeldPoint(held);
  return (id: string): IAutoMovieMotionHumanHeld.IPointResult => requireHumanValidation(point(id));
}

/** Read a held contact and report the model's available contact sites. */
export function readHumanHeldPoint(
  held: IAutoMovieMotionHumanHeld.IHeld,
): (id: string, filmTime?: number) => IAutoMovieResult<IAutoMovieMotionHumanHeld.IPointResult, IAutoMovieMotionError, null> {
  return (id, filmTime) => {
    const found: IAutoMovieAffordance | undefined = held.affordances.find(
      (affordance: IAutoMovieAffordance): boolean => affordance.id === id,
    );
    if (found === undefined)
      return refuseHumanMotion({
        kind: "affordance",
        axis: "point",
        value: `${held.prop}.${id}`,
        feasible: {
          kind: "alternatives",
          values: held.affordances.map(
            (affordance: IAutoMovieAffordance): string => affordance.id,
          ),
        },
        reason: `${held.prop} declares no contact named ${id}`,
        fix: "name one of the prop's contacts, or hold a prop that declares it",
      }, filmTime);
    const value: IAutoMovieMotionHumanHeld.IPointResult = {
      point: AutoMovieEngineVector3.add(
        held.frame.position,
        AutoMovieEngineQuaternion.rotateVector(
          held.frame.rotation,
          found.frame.translation,
        ),
      ),
      direction: AutoMovieEngineVector3.normalize(
        AutoMovieEngineQuaternion.rotateVector(
          held.frame.rotation,
          AutoMovieEngineQuaternion.rotateVector(found.frame.rotation, {
            x: 0,
            y: 1,
            z: 0,
          }),
        ),
      ),
    };
    return { success: true, value };
  };
}
