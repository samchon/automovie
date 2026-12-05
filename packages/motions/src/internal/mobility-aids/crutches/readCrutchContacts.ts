import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieAffordance } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { ICrutchContacts } from "./ICrutchContacts";

/**
 * Read a crutch's grip and tip.
 *
 * @param subject The crutch's subject, for the refusal.
 * @param affordances Its contacts.
 * @returns The crutch.
 * @throws When it declares no grip or no tip.
 */
export function readCrutchContacts(
  subject: string,
  affordances: readonly IAutoMovieAffordance[],
): ICrutchContacts {
  function find(id: string): IAutoMovieAffordance | undefined {
    return affordances.find(
      (a: IAutoMovieAffordance): boolean => a.id === id,
    );
  }
  const grip: IAutoMovieAffordance | undefined = find("grip");
  const tip: IAutoMovieAffordance | undefined = find("tip");
  if (grip === undefined || tip === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "crutch",
      value: subject,
      reason: "a crutch declares a grip and a tip",
      fix: "stage crutches with grip and tip contacts",
    });
  return {
    grip: grip.frame.translation,
    tip: tip.frame.translation,
    length: AutoMovieEngineVector3.distance(
      grip.frame.translation,
      tip.frame.translation,
    ),
  };
}
