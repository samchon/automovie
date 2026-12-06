import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanSeated,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanSeatNamedSupport } from "./prepareHumanSeatNamedSupport";
import type { IHumanSeatNamedSupport } from "./IHumanSeatNamedSupport";
import type { IHumanSeatDeclaredSupport } from "./IHumanSeatDeclaredSupport";

/**
 * The affordances a seat names for its sitter's sides, placed in the world:
 * where its feet rest (`IAutoMovieAffordance.footrests`) or what its hands
 * hold (`IAutoMovieAffordance.handholds`), each of any kind. A seat states
 * its own: one that names none rests the feet and holds the hands on
 * nothing of the object, and whether a leg or an arm reaches what it names
 * is the sitting law's to judge on the body that sits.
 * Throws: A refusal when the seat names an id the object does not have,
 * listing the ids it has.
 */
export function prepareHumanSeatDeclaredSupport(
  affordances: readonly IAutoMovieAffordance[],
  seat: IAutoMovieAffordance,
  field: "footrests" | "handholds",
): (world: IAutoMovieRigidTransform) => IHumanSeatDeclaredSupport {
  const names: Partial<Record<AutoMovieHumanSide, string>> =
    (field === "footrests" ? seat.footrests : seat.handholds) ?? {};
  const left: IHumanSeatNamedSupport | undefined = prepareHumanSeatNamedSupport(
    affordances,
    seat,
    field,
    "left",
    names.left,
  );
  const right: IHumanSeatNamedSupport | undefined = prepareHumanSeatNamedSupport(
    affordances,
    seat,
    field,
    "right",
    names.right,
  );
  return (world: IAutoMovieRigidTransform): IHumanSeatDeclaredSupport => {
    const l: IAutoMovieMotionHumanSeated.IHandhold | undefined =
      left?.frame(world);
    const r: IAutoMovieMotionHumanSeated.IHandhold | undefined =
      right?.frame(world);
    return {
      at: {
        ...(l === undefined ? {} : { left: l.position }),
        ...(r === undefined ? {} : { right: r.position }),
      },
      ids: {
        ...(left === undefined ? {} : { left: left.id }),
        ...(right === undefined ? {} : { right: right.id }),
      },
      frames: {
        ...(l === undefined ? {} : { left: l }),
        ...(r === undefined ? {} : { right: r }),
      },
    };
  };
}
