import type { IAutoMovieAffordance } from "@automovie/interface";

import { AutoMovieArchetypeArticulation } from "../../core/AutoMovieArchetypeArticulation";
import { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import type { IAutoMovieArchetypeProps } from "../../core/IAutoMovieArchetypeProps";

/**
 * Resolve one archetype's articulations, flexible geometry and held contact
 * axes.
 * Parameter props: Rest geometry and its original contact/span declarations.
 * Returns: Current parts/contact frames and the articulation owner's travels
 * for a request in the producer's units.
 * Through the articulation/span owners for
 * unsupported requests or invalid physical line constraints.
 */
export function preparePoseArchetype<Id extends string>(
  props: Pick<
    IAutoMovieArchetypeProps<Id, string>,
    "archetype" | "parts" | "affordances" | "spans"
  >,
): {
  (travels: ReadonlyMap<string, number>): IPosed<Id>;
  project: AutoMovieArchetypeArticulation.IPreparedPose["project"];
} {
  const articulate = AutoMovieArchetypeArticulation.preparePose(
    props.archetype,
    {
      parts: props.parts,
      affordances: props.affordances,
    },
  );
  const poseSpans = AutoMovieArchetypeSpan.preparePose(
    props.archetype,
    props.spans,
    props.parts,
  );
  const pose = (travels: ReadonlyMap<string, number>): IPosed<Id> => {
    const posed: AutoMovieArchetypeArticulation.IResult = articulate(travels);
    const spans: AutoMovieArchetypeSpan.IPose = poseSpans(
      posed.parts,
      posed.affordances,
    );
    // The poses keep the affordances' order, so each posed contact takes back the
    // id its rest declaration carried.
    return {
      ...posed,
      parts: spans.parts,
      affordances: spans.affordances.map(
        (a: IAutoMovieAffordance, i: number): IAutoMovieAffordance<Id> => ({
          ...a,
          id: props.affordances[i]!.id,
        }),
      ),
    };
  };
  return Object.assign(pose, { project: articulate.project });
}

type IPosed<Id extends string> = Omit<
  AutoMovieArchetypeArticulation.IResult,
  "affordances"
> & {
  affordances: IAutoMovieAffordance<Id>[];
};
