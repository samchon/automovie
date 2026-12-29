import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLink,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { answerWith } from "../staged-answers/answerWith";
import { findRigRules } from "../staging-reporting/findRigRules";
import { joinSolids } from "./joinSolids";

/** Prepare the solids of all bodies in one list, with what their rigs state of them. */
export function prepareSolids(
  rigs: readonly IAutoMovieResolvedRig[],
): IAutoMovieStagingResult<AutoMovieKinematicsClearanceMeasuring.IPrepared, AutoMovieKinematicsClearanceMeasuring.IPrepared> {
  if (rigs.length === 1) return prepareRig(rigs[0]!);
  const parts: ReturnType<typeof prepareRig>[] = rigs.map(prepareRig);
  return joinSolids(
    parts,
    AutoMoviePhysicsClearancePreparing.join({
      parts: parts.map(({ value }) => value.bodies),
    }),
  );
}

function prepareRig(
  rig: IAutoMovieResolvedRig,
): IAutoMovieStagingResult<AutoMovieKinematicsClearanceMeasuring.IPrepared, AutoMovieKinematicsClearanceMeasuring.IPrepared> {
  const declared: ReadonlyMap<string, IAutoMovieRigLink> = new Map(
    rig.rig.links.map((link) => [link.id, link]),
  );
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: rig.links.map(({ id, parent }) => ({
      parent,
      line: null,
      solids: declared.get(id)!.solids,
    })),
  });
  return answerWith(
    {
      bodies: prepared.value,
      first: Int32Array.of(0),
      rules: [findRigRules(rig)],
    },
    [...(prepared.success ? [] : prepared.errors), ...(prepared.warnings ?? [])],
  );
}
