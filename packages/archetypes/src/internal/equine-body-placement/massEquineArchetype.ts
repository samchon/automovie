import { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";

export function massEquineArchetype(withers: number, girth: number): number {
  return (
    AutoMovieArchetypeEquine.JENSEN.mass * (girth / AutoMovieArchetypeEquine.JENSEN.girth) ** 2 * (withers / AutoMovieArchetypeEquine.JENSEN.withers)
  );
}
