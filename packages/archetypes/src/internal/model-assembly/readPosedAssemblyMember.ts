import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeArticulation } from "../../core/AutoMovieArchetypeArticulation";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeAssembly } from "../../core/AutoMovieArchetypeAssembly";

/** Read a member posed by the assembly's uncoupled local articulations. */
export function readPosedAssemblyMember<M extends Readonly<Record<string, AutoMovieArchetypeAssembly.IMember>>, K extends keyof M & string>(assembly: string, members: M, key: K, travelOf: (id: AutoMovieArchetypeAssembly.Ids<M>) => number): AutoMovieArchetype<AutoMovieArchetypeAssembly.MemberId<M[K]>, AutoMovieArchetypeAssembly.MemberDimension<M[K]>> {
  const member: M[K] | undefined = members[key];
  if (member === undefined)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: assembly,
      axis: "member",
      value: key,
      feasible: { kind: "alternatives", values: Object.keys(members) },
      reason: `the assembly has no member "${key}"`,
      fix: "name one of the assembly's members",
    });
  const archetype: AutoMovieArchetype<
    AutoMovieArchetypeAssembly.MemberId<M[K]>,
    AutoMovieArchetypeAssembly.MemberDimension<M[K]>
  > = member.archetype;
  const state: Partial<
    Record<AutoMovieArchetypeAssembly.MemberId<M[K]>, number>
  > = {};
  for (const affordance of archetype.affordances) {
    if (
      !AutoMovieArchetypeArticulation.KINDS.includes(affordance.kind) ||
      affordance.follows !== undefined
    )
      continue;
    const travel: number = travelOf(`${key}/${affordance.id}`);
    if (travel !== 0) state[affordance.id] = travel;
  }
  return archetype.articulate(state);
}
