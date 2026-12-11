import { AutoMovieArchetypePassage } from "../../core/AutoMovieArchetypePassage";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";

/** Admit a passage: refuse its first conflict. */
export function admitPassageArchetype(archetype: string, props: AutoMovieArchetypePassage.IProps): void {
  const found: AutoMovieArchetypePassage.IConflict[] = readArchetypeOperation(AutoMovieArchetypePassage.conflicts(
    archetype,
    props,
  ));
  if (found.length === 0) return;
  const first: AutoMovieArchetypePassage.IConflict = found[0]!;
  const ids: string[] = props.participants.map(
    (participant: AutoMovieArchetypePassage.IParticipant): string => participant.id,
  );
  const routed: number = ids.includes(first.other)
    ? ids.indexOf(first.other)
    : ids.indexOf(first.subject);
  throw createArchetypeError({
    kind: "parameter",
    archetype,
    axis: `participants[${routed}].plan`,
    value: first,
    feasible: {
      kind: "range",
      minimum: first.required,
      maximum: null,
      unit: "m",
    },
    reason: `${first.subject} and ${first.other} come within ${first.clearance} m from ${first.from} s to ${first.to} s, closest at ${first.seconds} s, inside their ${first.required} m margin`,
    fix: "reroute or retime one of them through that interval, or space their marks wider",
  });
}
