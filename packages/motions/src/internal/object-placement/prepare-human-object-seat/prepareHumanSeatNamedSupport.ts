import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanSeated,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IHumanSeatNamedSupport } from "./IHumanSeatNamedSupport";

/**
 * One affordance a seat names for a side of its sitter, resolved once; none
 * where it names none.
 */
export function prepareHumanSeatNamedSupport(
  affordances: readonly IAutoMovieAffordance[],
  seat: IAutoMovieAffordance,
  field: "footrests" | "handholds",
  side: AutoMovieHumanSide,
  id: string | undefined,
): IHumanSeatNamedSupport | undefined {
  if (id === undefined) return undefined;
  const named: IAutoMovieAffordance | undefined = affordances.find(
    (affordance: IAutoMovieAffordance): boolean => affordance.id === id,
  );
  if (named === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: field,
      value: id,
      feasible: {
        kind: "alternatives",
        values: affordances.map(
          (affordance: IAutoMovieAffordance): string => affordance.id,
        ),
      },
      reason: `the seat ${seat.id} names ${id} for its sitter's ${side} ${field === "footrests" ? "foot" : "hand"}, and the object has no such affordance`,
      fix: "name one of the object's affordances, or give the object the one it names",
    });
  return {
    id: named.id,
    frame: (
      world: IAutoMovieRigidTransform,
    ): IAutoMovieMotionHumanSeated.IHandhold => ({
      position: AutoMovieEngineVector3.add(
        world.position,
        AutoMovieEngineQuaternion.rotateVector(
          world.rotation,
          named.frame.translation,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        world.rotation,
        named.frame.rotation,
      ),
      ...(named.aperture === undefined
        ? {}
        : { aperture: named.aperture }),
    }),
  };
}
