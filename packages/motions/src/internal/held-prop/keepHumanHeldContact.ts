import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanHeld,
} from "@automovie/interface";
import { humanHeldGrip } from "../../compose/internal/humanHeldGrip";
import { humanHeldHold } from "../../compose/internal/humanHeldHold";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";

/*
 * A plan whose hand grips its prop through the whole act and keeps it after:
 * the grip window that takes the hand over from the hold the prop came with,
 * and the hold the act leaves.
 * Parameter context: The action's context; the fingers are read at the entry.
 * Parameter plan: The act's plan, whose arm was built with the fingers kept.
 * Parameter side: The holding hand.
 * Parameter subject: The prop's subject id.
 * Returns: The plan.
 */
export function keepHumanHeldContact(
  context: Pick<IAutoMovieMotionHumanActionContext, KeptContext>,
  plan: IAutoMovieMotionHumanActionPlan,
  side: AutoMovieHumanSide,
  subject: string,
): IAutoMovieMotionHumanActionPlan {
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    side,
    subject,
  );
  const grip = humanHeldGrip(held);
  const holds = [humanHeldHold(context, held)];
  function keep(source: IAutoMovieMotionHumanActionPlan): IAutoMovieMotionHumanActionPlan {
    const { prepare: _prepare, ...prepared } = source;
    return { ...prepared, contacts: [...source.contacts, grip], holds };
  }
  return {
    ...keep(plan),
    ...(plan.prepare === undefined
      ? {}
      : { prepare: () => keep(plan.prepare!()) }),
  };
}

/*
 * The alternatives of `KeptContext`'s site.
 */
type KeptContext = "body" | "entry" | "prop";
