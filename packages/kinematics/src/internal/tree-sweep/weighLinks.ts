import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLink,
  IAutoMovieRigMass,
} from "@automovie/interface";
import { AutoMoviePhysicsMassAssuming } from "@automovie/physics";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { stagedFinding } from "../staged-motion/stagedFinding";

/**
 * Give the mass of each link of a rig, with a warning for each one that had to be assumed.
 *
 * A body falls, leans and is carried however little its rig states. So a link without a mass
 * weighs as much as its solids would in water, and the number is told.
 */
export function weighLinks(
  { rig, links }: IAutoMovieResolvedRig,
): { readonly masses: readonly IAutoMovieRigMass[]; readonly findings: readonly StagedFinding[] } {
  const stated: ReadonlyMap<string, readonly [number: number, link: IAutoMovieRigLink]> = new Map(
    rig.links.map((link, number) => [link.id, [number, link]]),
  );
  const findings: StagedFinding[] = [];
  const tell = (
    segments: StagedFinding["segments"],
    value: number,
    expected: string,
    reason: string,
    fix: string,
  ): void => {
    findings.push({
      ...stagedFinding(PRODUCER, { kind: "missing", segments, value, expected, reason, fix }),
      severity: "warning",
    });
  };
  const masses: readonly IAutoMovieRigMass[] = links.map((
    { id },
  ): IAutoMovieRigMass => {
    const [number, link] = stated.get(id)!;
    if (link.mass !== null) return link.mass;
    const assumed: IAutoMovieRigMass = AutoMoviePhysicsMassAssuming.assume({ solids: link.solids });
    tell(
      ["links", number, "mass"], assumed.mass, `The mass of the link ${id}`,
      `The rig ${rig.id} does not state what ${id} weighs. It counts as ${assumed.mass} kg, by the volume of its solids in water.`,
      `State the mass of ${id}, 0 kilograms when it has none.`,
    );
    return assumed;
  });
  if (masses.every(({ mass }) => mass === 0))
    tell(
      ["links"], 0, `A mass above 0 kilograms in ${rig.id}`,
      `Every link of ${rig.id} weighs 0 kilograms. All links count alike for the place of its centre, and nothing bears a load for it.`,
      "State the mass of at least one link.",
    );
  return { masses, findings };
}

const PRODUCER: string = "AutoMovieKinematicsTreeSweep.sweep";
