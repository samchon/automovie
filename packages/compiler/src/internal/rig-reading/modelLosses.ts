import type { IAutoMovieRigLink } from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IRigFinding } from "./IRigFinding";
import { rigFinding } from "./rigFinding";
import { soleSphere } from "./soleSphere";

/**
 * Name what a model states and its rig cannot carry, one warning for each kind of
 * statement.
 *
 * Nothing of it is dropped in silence, because a motion that needs it would then be wrong
 * without a sign. A part that the model states as a loose part of its rig is carried
 * there and is not named.
 */
export function modelLosses(
  source: Pick<
    IModelSource,
    "affordances" | "beams" | "drag" | "entity" | "gear" | "joints" | "lines" | "outcome" | "statedRig" | "yields"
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
  const { gear } = source;
  const drive: readonly string[] = gear === null
    ? []
    : (["chain", "resistance", "suspension"] as const).filter((name) => Object.hasOwn(gear, name));
  return [
    lose([...oneWay], "A follower that cannot drive its leader is coupled in both directions."),
    lose(
      source.affordances
        .filter((contact) => contact.travel !== undefined && !joints.has(contact.id))
        .map((contact) => contact.id),
      "A contact that travels without a joint stands still.",
    ),
    lose(
      source.affordances.filter((contact) => contact.symmetry === "half").map((contact) => contact.id),
      "A grip that fits after half a turn as well is held one way.",
    ),
    lose(rigid(source.lines.map((line) => line.id)), "A line between two points has no matter, so it is no part of the rig."),
    lose(rigid(Object.keys(source.beams)), "Blades that bend in the wind do so in the drawing only."),
    lose(rigid(Object.keys(source.yields)), "A part that gives way is rigid."),
    lose(
      source.drag === null || round ? [] : ["drag"],
      "The measured drag belongs to one side of the body, and the model does not say to which.",
    ),
    lose(struck, "What an impact does to the body is stated by the staging and not by the rig."),
    lose(drive, "How the wheels are driven, slowed and sprung is no part of the rig."),
  ].filter((finding) => finding !== null);
}

function lose(names: readonly string[], reason: string): IRigFinding | null {
  return names.length === 0 ? null : rigFinding({
    kind: "unsupported",
    severity: "warning",
    segments: [],
    value: names.join(", "),
    expected: "A statement that a rig carries",
    reason,
    fix: "Nothing, where no motion needs it. State it in the rig of the model where one does.",
  });
}
