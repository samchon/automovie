import { coordinateName } from "../least-work/coordinateName";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IRelationCoordinates } from "./IRelationCoordinates";
import type { IRelationGroup } from "./IRelationGroup";
import type { IRelationLack } from "./IRelationLack";
import type { IRelationPair } from "./IRelationPair";
import type { IRelationTask } from "./IRelationTask";
import type { IRigBox } from "./IRigBox";
import { findRelationCoordinates } from "./findRelationCoordinates";
import { prepareRigBox } from "./prepareRigBox";

/**
 * Join the pairs of a relation that the same coordinates move, so that each pose serves all of them.
 *
 * @param errors Receives each coordinate whose values have no end.
 */
export function groupPairs(
  { rig, ask, ranges }: IRelationTask,
  errors: StagedFinding[],
): readonly IRelationGroup[] {
  const joined: Map<string, { readonly pairs: IRelationPair[]; readonly coordinates: IRelationCoordinates }> = new Map();
  for (const pair of ask.pairs) {
    const coordinates: IRelationCoordinates = findRelationCoordinates(
      rig,
      pair.a.link,
      pair.b.link,
      ranges,
    );
    const key: string = coordinates.counted.join(" ");
    const known: { readonly pairs: IRelationPair[] } | undefined = joined.get(
      key,
    );
    if (known === undefined) joined.set(key, { pairs: [pair], coordinates });
    else known.pairs.push(pair);
  }
  return [...joined.values()].map(({ pairs, coordinates }): IRelationGroup => {
    const box: IRigBox | IRelationLack = prepareRigBox(
      rig,
      coordinates,
      ranges,
      errors,
    );
    return {
      pairs,
      coordinates,
      box: "missing" in box || box.parameters.length <= PARAMETERS
        ? box
        : tooMany(box),
    };
  });

  function tooMany({ parameters }: IRigBox): IRelationLack {
    return {
      untested: false,
      missing: `A proof over ${parameters.length} coordinates, which are more than ${PARAMETERS}: ${parameters.map((one) => `"${coordinateName(rig, one)}"`).join(", ")}.`,
    };
  }
}

/** Greatest number of parameters over which a proof is tried. Each one multiplies the poses by 4 to 8. */
const PARAMETERS: number = 6;
