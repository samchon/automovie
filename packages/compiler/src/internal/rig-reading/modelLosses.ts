import type { IAutoMovieRigLink } from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IRigFinding } from "./IRigFinding";
import { rigLoss } from "./rigLoss";
import { soleSphere } from "./soleSphere";

/**
 * Name what a model states and its rig cannot carry, one warning for each kind of
 * statement.
 *
 * Nothing of it is dropped in silence, because a motion that needs it would then be wrong
 * without a sign. A part that the model states as a loose part of its rig is carried
 * there and is not named. A limp part and a line name their own losses where they are laid
 * out.
 */
export function modelLosses(
  source: Pick<
    IModelSource,
    "affordances" | "beams" | "drag" | "entity" | "gear" | "joints" | "outcome" | "solids" | "statedRig" | "yields"
  >,
  links: readonly IAutoMovieRigLink[],
): readonly IRigFinding[] {
  const joints: ReadonlySet<string> = new Set(source.joints.map((joint) => joint.id));
  const loose: ReadonlySet<string> = new Set((source.statedRig?.loose ?? []).map((part) => part.id));
  const rigid = (names: readonly string[]): readonly string[] => names.filter((name) => !loose.has(name));
  const oneWay: Set<string> = new Set(
    source.affordances.filter((contact) => contact.follows?.reversible === false).map((contact) => contact.id),
  );
  for (const { bone, joint } of source.entity?.rig.bones ?? [])
    if (joint.type !== "fixed" && joint.type !== "spherical" && joint.coupling?.reversible === false) oneWay.add(bone);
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
    : (["belts", "chain", "resistance", "suspension"] as const).filter((name) => Object.hasOwn(gear, name));
  const rolling: ReadonlySet<string> = new Set(
    source.affordances.filter((contact) => contact.rollingRadius !== undefined).map((contact) => contact.id),
  );
  const still: readonly string[] = gear === null || !("wheels" in gear)
    ? []
    : [...gear.wheels, ...("front" in gear ? gear.front?.wheels ?? [] : [])]
      .map((wheel) => wheel.spin)
      .filter((spin) => !rolling.has(spin));
  return [
    rigLoss([...oneWay], "A follower that cannot drive its leader is coupled in both directions."),
    rigLoss(
      source.affordances
        .filter((contact) => contact.travel !== undefined && !joints.has(contact.id))
        .map((contact) => contact.id),
      "A contact that travels without a joint stands still.",
    ),
    rigLoss(
      source.affordances.filter((contact) => contact.symmetry === "half").map((contact) => contact.id),
      "A grip that fits after half a turn as well is held one way.",
    ),
    rigLoss(rigid(Object.keys(source.beams)), "Blades that bend in the wind do so in the drawing only."),
    rigLoss(rigid(hollow), "A filled part without a solid has no surface to press."),
    rigLoss(
      source.drag === null || round ? [] : ["drag"],
      "The measured drag belongs to one side of the body, and the model does not say to which.",
    ),
    rigLoss(struck, "What an impact does to the body is stated by the staging and not by the rig."),
    rigLoss(drive, "How the wheels are driven, slowed and sprung is no part of the rig. Wheels that turn together state at their joints what they follow."),
    rigLoss(still, "A wheel whose joint states no rolling radius has no round tread. State `rollingRadius` at the joint."),
  ].filter((finding) => finding !== null);
}
