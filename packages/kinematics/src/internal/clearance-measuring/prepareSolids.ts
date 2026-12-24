import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLink,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { answerWith } from "../staged-answers/answerWith";
import { findRigRules } from "../staging-reporting/findRigRules";

/** Prepare the solids of all bodies in one list, with what their rigs state of them. */
export function prepareSolids(
  rigs: readonly IAutoMovieResolvedRig[],
): IAutoMovieStagingResult<AutoMovieKinematicsClearanceMeasuring.IPrepared, AutoMovieKinematicsClearanceMeasuring.IPrepared> {
  const links: AutoMoviePhysicsClearancePreparing.ILink[] = [];
  const first: Int32Array = Int32Array.from(rigs, (rig): number => {
    const begin: number = links.length;
    const declared: ReadonlyMap<string, IAutoMovieRigLink> = new Map(
      rig.rig.links.map((link) => [link.id, link]),
    );
    for (const { id, parent } of rig.links)
      links.push({ parent: parent < 0 ? -1 : begin + parent, line: null, solids: declared.get(id)!.solids });
    return begin;
  });
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links });
  return answerWith({ bodies: prepared.value, first, rules: rigs.map(findRigRules) }, [
    ...(prepared.success ? [] : prepared.errors),
    ...(prepared.warnings ?? []),
  ]);
}
