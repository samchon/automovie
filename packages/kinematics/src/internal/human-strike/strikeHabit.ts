import { AutoMovieGeometryRandom as Random } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieProficiency,
  IAutoMovieResult,
} from "@automovie/interface";

import { proficiencyShare } from "../human-selection/proficiencyShare";
import { responseDelay } from "../human-selection/responseDelay";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { drawMiss } from "../projectile-flight/drawMiss";
import { throwerOf } from "../projectile-flight/throwerOf";
import type { IStrikeHabit } from "./IStrikeHabit";
import type { IStrikePlan } from "./IStrikePlan";

/** Seconds that turn the mean speed of an aimed movement into its spread, `IAutoMovieProficiency`. */
const SPREAD: { readonly novice: number; readonly elite: number } = { novice: 0.012, elite: 0.004 };

/**
 * Read how fast a performer answers a moving target and how widely their blows
 * spread.
 *
 * The delay is the draw of the seen reaction. The spread of an aimed movement is
 * its mean speed times a constant of the skill (Schmidt et al. 1979).
 *
 * @param contact The name of the contact instant, which separates the draws of
 *   the blows of one occurrence.
 */
export function strikeHabit(
  snapshot: Pick<IPerformanceSnapshot, "performers">,
  row: Reader.IAction,
  { goal, tracking, spread }: IStrikePlan,
  contact: string,
): IAutoMovieResult<Omit<IStrikeHabit, "speed">, IAutoMovieCompilerFinding, null> {
  const { seed, skill }: ReturnType<typeof throwerOf> = throwerOf(snapshot, row);
  let delay: number = goal.delay ?? 0;
  if (tracking === "corrected" && goal.delay === undefined) {
    if (seed === undefined) return motionFailure("motion.strike", "reference", row.performer, "a seeded performer",
      "A corrected blow answers its target after a reaction that the performer's seed draws.", [row.action, "tracking"]);
    const morale: number | undefined = snapshot.performers.find(({ id }) => id === row.performer)?.profile?.attributes?.morale;
    delay = responseDelay("reaction", Random.deriveSeed(String(seed), row.performer, row.action, row.occurrence.root,
      ...row.occurrence.path, `[${row.occurrence.iterations.join(",")}]`, "latency", "seen", `s:${contact}`, "0"),
    morale, 0, "seen");
  }
  const read: IAutoMovieProficiency | undefined = spread?.skill === undefined ? skill : { type: "continuous", p: spread.skill };
  if (!spread || seed === undefined || !read) return { success: true, value: { delay } };
  const constant: number = spread.variation * (SPREAD.novice + (SPREAD.elite - SPREAD.novice) * proficiencyShare(read, "path"));
  return { success: true, value: { delay,
    miss: (pace, radius) => drawMiss(seed, row, `strike:${contact}`, constant * pace, radius) } };
}
