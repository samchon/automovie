import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/** Read one resolved articulation travel or list the model's authored choices. */
export function readModelArticulationTravel(archetype: string, travels: ReadonlyMap<string, number>, id: string): number {
  const travel: number | undefined = travels.get(id);
  if (travel !== undefined) return travel;
  throw new AutoMovieArchetypeRefusal({
    kind: "articulation",
    archetype: archetype,
    axis: "articulation",
    value: id,
    feasible: { kind: "alternatives", values: [...travels.keys()] },
    reason: `"${id}" is not an articulation of this model`,
    fix: "name one of the model's articulations",
  });
}
