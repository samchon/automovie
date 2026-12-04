import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Read distance along a named affordance from its centre in metres. */
export function readHumanAffordanceSpan(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop">,
  subject: string,
  id: string,
  share: number,
): ISpan {
  AutoMovieMotionHumanRefusal.Bound.within("site.along", share, -0.5, 0.5);
  const read: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const found: IAutoMovieAffordance | undefined = (
    read.prop.affordances ?? []
  ).find((affordance: IAutoMovieAffordance): boolean => affordance.id === id);
  if (found === undefined || found.length === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "site",
      value: `${subject}.${id}`,
      feasible: {
        kind: "alternatives",
        values: (read.prop.affordances ?? [])
          .filter(
            (affordance: IAutoMovieAffordance): boolean =>
              affordance.length !== undefined,
          )
          .map((affordance: IAutoMovieAffordance): string => affordance.id),
      },
      reason: `${subject} declares no contact named ${id} with a length to lie along`,
      fix: "name a contact of the prop that has a length, or state the site as an offset",
    });
  return { read, found, distance: share * found.length };
}

interface ISpan {
  read: IAutoMovieMotionHumanPropReader;
  found: IAutoMovieAffordance;
  distance: number;
}
