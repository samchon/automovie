import type { AutoMovieStagingFindingKind, IAutoMovieCompilerRegistry, IAutoMovieStagingResult } from "@automovie/interface";

import { coordinateName } from "../least-work/coordinateName";
import type { IRelationCoordinates } from "./IRelationCoordinates";
import type { IRelationGroup } from "./IRelationGroup";
import type { IRelationPair } from "./IRelationPair";
import type { IRelationTask } from "./IRelationTask";
import type { IRigBox } from "./IRigBox";
import { findRelationCoordinates } from "./findRelationCoordinates";
import { prepareRigBox } from "./prepareRigBox";

/** Greatest number of parameters over which a proof is tried. Each one multiplies the poses by 4 to 8. */
const PARAMETERS: number = 6;

/** Join the pairs of a relation that the same coordinates move, so that each pose serves all of them. */
export function groupPairs({ rig, ask, ranges }: IRelationTask): IAutoMovieStagingResult<readonly IRelationGroup[]> {
  const joined: Map<string, { readonly pairs: IRelationPair[]; readonly coordinates: IRelationCoordinates }> = new Map();
  for (const pair of ask.pairs) {
    const coordinates: IRelationCoordinates = findRelationCoordinates(rig, pair.a.link, pair.b.link, ranges);
    const key: string = coordinates.counted.join(" ");
    const known: { readonly pairs: IRelationPair[] } | undefined = joined.get(key);
    if (known === undefined) joined.set(key, { pairs: [pair], coordinates });
    else known.pairs.push(pair);
  }
  const groups: IRelationGroup[] = [];
  for (const { pairs, coordinates } of joined.values()) {
    const box: IRigBox | IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> | string = prepareRigBox(rig, coordinates, ranges);
    if (typeof box !== "string" && "producer" in box) return { success: false, value: null, errors: [box] };
    groups.push({ pairs, coordinates, box: typeof box === "string" || box.parameters.length <= PARAMETERS ? box : tooMany(box) });
  }
  return { success: true, value: groups };

  function tooMany({ parameters }: IRigBox): string {
    return `A proof over ${parameters.length} coordinates, which are more than ${PARAMETERS}: ${parameters.map((one) => `"${coordinateName(rig, one)}"`).join(", ")}.`;
  }
}
