import type { ITimed } from "../leg-solving/ITimed";

/** A closed group contains every owner of a statement or none of them. */
export function participantStatement(
  { reads, staging }: Pick<ITimed, "reads" | "staging">,
  participants: Int32Array,
): (number: number) => boolean {
  const members = new Set(participants);
  return (number) => {
    const use = reads.statements[number]!;
    const owner = use.unknowns[0]?.body ?? use.may[0]?.body ?? use.ends[0]?.body ??
      use.masses[0] ?? staging.statements[number]!.bodies[0];
    return owner === undefined || owner < 0 || members.has(owner);
  };
}
