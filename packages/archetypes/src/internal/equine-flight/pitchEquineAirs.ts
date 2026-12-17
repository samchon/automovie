import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/equine/AutoMovieArchetypeEquineStanceCue";

/*
 * The school airs above the ground, as stance rows: the held pesade and levade,
 * the courbette's hind-leg leaps and the capriole's leap with its hind kick.
 *
 * The pesade and levade are a rear held at their sources' trunk angles: 45
 * degrees and about 30 to 35 degrees with the ground (Airs above the ground,
 * Wikipedia; IFCE Equipedia), the levade taken at 32.5, the middle of its
 * range. The courbette starts as a levade and, through its hold, leaps forward
 * on the hind legs: each leap is a ballistic flight whose height follows from
 * its duration, h = g T² / 8, with the hind limbs tucked and the forelegs kept
 * off the floor; the forehand then comes down where the leaps end. The capriole
 * gathers, then the whole horse flies for its hold, its height again g T² / 8,
 * the forelegs tucked and the hind legs kicking out at the top, and lands on
 * all four where it took off. The Spanish walk is
 * `AutoMovieArchetypeEquineSpanishWalk`'s layer over a walk. Leap travel, the
 * gathering drop and the tucked joint turns are authored.
 */
/**
 * The trunk pitch a held air takes, degrees: the pesade's 45 and the middle
 * of the levade's 30 to 35 (Airs above the ground, Wikipedia).
 * @param air The air.
 * @returns Its pitch, degrees.
 */
export function pitchEquineAirs(
  air: AutoMovieArchetypeEquineStanceCue.Air,
): number {
  return air === "pesade" ? 45 : 32.5;
}
