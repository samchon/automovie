import { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";

/**
 * An equid's mass from its height at the withers and its heart girth, where no
 * mass was read with its size: the warmbloods' mean mass scaled by the girth's
 * ratio squared times the height's.
 */
export function massEquineArchetype(withers: number, girth: number): number {
  return (
    AutoMovieArchetypeEquine.JENSEN.mass * (girth / AutoMovieArchetypeEquine.JENSEN.girth) ** 2 * (withers / AutoMovieArchetypeEquine.JENSEN.withers)
  );
}
