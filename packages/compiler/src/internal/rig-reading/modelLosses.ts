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
 * out.
 *
 * @param links The links of the rig, with what they state about a stream.
 * @todo The warning on what drives, slows and springs wheels waits for joints of a model that state a damping,
 *   a stiffness and a strength, as a freedom of a rig does. Then these go into the freedoms, and the running
 *   gear is not read here any more.
 */
export function modelLosses(
  source: Pick<
    IModelSource,
    "affordances" | "beams" | "drag" | "entity" | "gear" | "joints" | "outcome" | "solids" | "statedRig" | "yields"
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
  const { gear } = source;
  const drive: readonly string[] = gear === null
    ? []
    : (["belts", "chain", "resistance", "suspension"] as const).filter((name) =>
        Object.hasOwn(gear, name),
      );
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
    rigLoss(rigid(hollow), "A filled part without a solid has no surface to press."),
    rigLoss(
      source.drag === null || round || links.some((link) => link.flow !== undefined) ? [] : ["drag"],
      source.drag?.out === undefined
        ? "The measured drag belongs to one side of the body, and the model does not say to which."
        : "No face of the body can take the measured drag, because it shows none to that side or its round parts take more. It is pushed as a body without a measurement.",
    ),
    rigLoss(struck, "What an impact does to the body is stated by the staging and not by the rig."),
    rigLoss(drive, "How the wheels are driven, slowed and sprung is no part of the rig. Wheels that turn together state at their joints what they follow."),
  ].filter((finding) => finding !== null);
}
