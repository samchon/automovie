import type { IAutoMovieRigLink } from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IRigFinding } from "./IRigFinding";
import { rigLoss } from "./rigLoss";
import { siteTurns } from "./siteTurns";
import { soleSphere } from "./soleSphere";

/**
 * Name what a model states and its rig cannot carry, one warning for each kind of
 * statement.
 *
 * Nothing of it is dropped in silence, because a motion that needs it would then be wrong
 * without a sign. A part that the model states as a loose part of its rig is carried
 * there and is not named. A limp part and a line name their own losses where they are laid
 * out, and Physics names a measured drag that it cannot lay on the links.
 *
 * What drives, slows and springs a wheel is stated for its coordinate in the `rig` of the
 * declaration, and what turns together by the couplings there.
 *
 * @param links The links of the rig. A single ball carries its rolling, so that is not lost.
 */
export function modelLosses(
  source: Pick<
    IModelSource,
    "affordances" | "beams" | "entity" | "joints" | "outcome" | "solids" | "statedRig" | "yields"
  >,
  links: readonly IAutoMovieRigLink[],
): readonly IRigFinding[] {
  const joints: ReadonlySet<string> = new Set(
    source.joints.map((joint) => joint.id),
  );
  const loose: ReadonlySet<string> = new Set(
    (source.statedRig?.loose ?? []).map((part) => part.id),
  );
  const rigid = (names: readonly string[]): readonly string[] => names.filter(
    (name) => !loose.has(name),
  );
  const round: boolean = soleSphere(links) !== null;
  const struck: readonly string[] = Object.entries(source.outcome ?? {})
    .filter(([name, value]) => value !== undefined && !(name === "rolling" && round))
    .map(([name]) => name);
  const hollow: readonly string[] = Object.entries(source.yields)
    .filter(([part, give]) => give.type === "squeeze" && (source.solids[part] ?? []).length === 0)
    .map(([part]) => part);
  return [
    rigLoss(
      source.affordances
        .filter((contact) => contact.travel !== undefined && !joints.has(contact.id))
        .map((contact) => contact.id),
      "A contact that travels without a joint stands still.",
    ),
    rigLoss(
      source.affordances.filter((contact) => contact.symmetry === "half" && siteTurns(contact) === null).map((
        contact,
      ) => contact.id),
      "A grip that fits after half a turn as well is held one way, because its surface lies beside the line about which it turns.",
    ),
    rigLoss(rigid(Object.keys(source.beams)), "Blades that bend in the wind do so in the drawing only."),
    rigLoss(
      source.affordances.filter(({ beam }) => beam !== undefined).map(({ id }) => id),
      "A limb weighs what its parts weigh. The density of its beam is not compared with that, so twigs that it adds have no weight.",
    ),
    rigLoss(rigid(hollow), "A filled part without a solid has no surface to press."),
    rigLoss(struck, "What an impact does to the body is stated by the staging and not by the rig."),
  ].filter((finding) => finding !== null);
}
