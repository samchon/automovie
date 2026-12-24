import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { findRigRules } from "../staging-reporting/findRigRules";

/** What the rig of each body states between its own solids. A rig that several bodies have is asked once. */
export function readRules({ bodies }: IAutoMovieResolvedStaging): readonly (readonly AutoMovieKinematicsClearanceMeasuring.IRule[])[] {
  const known: Map<string, readonly AutoMovieKinematicsClearanceMeasuring.IRule[]> = new Map();
  return bodies.map(({ rig }) => {
    const rules: readonly AutoMovieKinematicsClearanceMeasuring.IRule[] = known.get(rig.digest) ?? findRigRules(rig);
    known.set(rig.digest, rules);
    return rules;
  });
}
