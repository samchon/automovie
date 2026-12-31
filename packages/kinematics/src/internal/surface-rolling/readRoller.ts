import type {
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IRoller } from "./IRoller";
import type { IRollingPair } from "./IRollingPair";
import { findSpin } from "./findSpin";
import { findSteer } from "./findSteer";
import { seePair } from "./seePair";

/**
 * Read a relation as one round side over another one, `null` where nothing in it rolls, or say what is missing.
 *
 * @reference [R. M. Murray, Z. Li and S. S. Sastry, A Mathematical Introduction to Robotic Manipulation (CRC Press, 1994), Ch. 5](https://www.cds.caltech.edu/~murray/mlswiki/): rigid-body rolling contact geometry, spin-axis identification, and caster-trail steering kinematics.
 */
export function readRoller(
  staging: IAutoMovieResolvedStaging,
  number: number,
): IRoller | string | null {
  const { statement, frames } = staging.statements[number]!;
  if (statement.type !== "relation" || statement.meet !== "surfaces")
    return null;
  const held: IRoller["held"] = [
    statement.hold?.x?.type !== "open",
    statement.hold?.z?.type !== "open",
  ];
  if (!held[0] && !held[1]) return null;
  const pair: IRollingPair | string | null = seePair(
    staging,
    frames[0]!,
    frames[1]!,
  );
  if (pair === null || typeof pair === "string") return pair;
  const { round } = pair;
  const tolerance = { ...staging.staging.tolerance, ...statement.tolerance };
  const isOpen = (turn: "turnX" | "turnY" | "turnZ"): boolean => statement.hold?.[turn]?.type ===
    "open";
  const isFree: boolean = isOpen("turnX") && isOpen("turnY") && isOpen("turnZ");
  // The turns count in the axes of the first side. Where that is the round one they roll along with it.
  const heads: boolean = pair.first ? isFree : isOpen("turnY");
  // A round side that the world carries never turns.
  if (round.body < 0)
    return { statement: number, tolerance, pair, held, spin: -1, steer: -1, trail: 0, heads, tumbles: false };
  const { rig } = staging.bodies[round.body]!;
  const spin: number = findSpin(rig, round, tolerance);
  const steer: ReturnType<typeof findSteer> = heads
    ? findSteer(staging, pair, spin)
    : null;
  return {
    statement: number,
    tolerance,
    pair,
    held,
    spin,
    steer: steer?.coordinate ?? -1,
    trail: steer?.trail ?? 0,
    heads,
    tumbles: isFree && isRigid(rig, round.link),
  };
}

function isRigid({ links }: IAutoMovieResolvedRig, link: number): boolean {
  for (let one: number = link; one > 0; one = links[one]!.parent)
    if (
    links[one]!.count >
    0
  )
    return false;
  return true;
}
