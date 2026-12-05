import type {
  IAutoMovieMotionHumanClimbLadder,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionHumanWallClimb,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Build the stances for `AutoMovieMotionHumanChain.support` from a route on fixed wall holds.
 * Each stance owns at least three distinct holds. Releasing one foot before the
 * other takes its hold stages a swap without sharing a contact point. Hand
 * targets locate the grip socket and foot targets locate the toes. Quaine and
 * Martin measured the change from four contacts to three in _A biomechanical
 * study of equilibrium in sport rock climbing_ (1999, DOI
 * 10.1016/S0966-6362(99)00024-7). The support planner owns contact placement,
 * timing and reach refusals. Finger closure and wall contact forces are outside
 * the point fit.
 * Parameter route: The starting holds and the ordered one-limb changes.
 * Returns: The support parameters for the route.
 * If two limbs claim one hold or an explicit release
 * would leave fewer than three assignments.
 */
export function wallClimbSupport(
  route: IAutoMovieMotionHumanWallClimb,
): IAutoMovieMotionHumanSupport.IParams {
  type Hold = IAutoMovieMotionHumanWallClimb.IHold;
  // The holds by place in `LIMBS`.
  function stance(
    holds: readonly (Hold | undefined)[],
    move?: IAutoMovieMotionHumanWallClimb.IMove,
  ): IAutoMovieMotionHumanSupport.IStance {
    const contacts: IAutoMovieMotionHumanSupport.IContact[] = [];
    for (const [place, limb] of LIMBS.entries()) {
      const target: Hold | undefined = holds[place];
      if (target === undefined) continue;
      const other: IAutoMovieMotionHumanClimbLadder.Limb | undefined =
        LIMBS.slice(0, place).find(
          (
            _: IAutoMovieMotionHumanClimbLadder.Limb,
            earlier: number,
          ): boolean =>
            holds[earlier] !== undefined && sameHold(holds[earlier]!, target),
        );
      if (other !== undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: move === undefined ? "start" : "moves",
          value: target,
          reason: `${limb} and ${other} cannot occupy the same wall hold`,
          fix: "release the occupied hold before assigning it to another limb",
        });
      contacts.push({
        part: limb,
        kind: place < 2 ? "grip" : "bear",
        target,
      });
    }
    return {
      contacts,
      ...(move?.duration === undefined ? {} : { duration: move.duration }),
      ...(move?.event === undefined ? {} : { event: move.event }),
      ...(move?.turn === undefined ? {} : { turn: move.turn }),
    };
  }
  let holds: (Hold | undefined)[] = LIMBS.map(
    (limb: IAutoMovieMotionHumanClimbLadder.Limb): Hold | undefined =>
      route.start[limb],
  );
  const stances: IAutoMovieMotionHumanSupport.IStance[] = [stance(holds)];
  for (const move of route.moves) {
    // The authored limb is resolved to its place once, here.
    const place: number = LIMBS.indexOf(move.limb);
    if (move.to === null) {
      if (holds.some((held: Hold | undefined): boolean => held === undefined))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "moves",
          value: move.limb,
          feasible: null,
          reason: "a wall-climb release must leave three contacts",
          fix: "acquire a hold with the free limb before releasing another",
        });
      holds = holds.map((held: Hold | undefined, i: number) =>
        i === place ? undefined : held,
      );
    } else {
      const taken: Hold = move.to;
      holds = holds.map((held: Hold | undefined, i: number) =>
        i === place ? taken : held,
      );
    }
    stances.push(stance(holds, move));
  }
  return { stances };
}

/**
 * The hands and feet, in a fixed traversal order for each stance.
 */
const LIMBS: readonly IAutoMovieMotionHumanClimbLadder.Limb[] = [
  "leftHand",
  "rightHand",
  "leftFoot",
  "rightFoot",
];

/**
 * Whether two authored hold locations are one, before a scene resolves its
 * frame: the same named prop point, or the same explicit point in its frame.
 * Parameter a: One location.
 * Parameter b: The other.
 * Returns: Whether two limbs would claim one location.
 */
function sameHold(
  a: IAutoMovieMotionHumanWallClimb.IHold,
  b: IAutoMovieMotionHumanWallClimb.IHold,
): boolean {
  if (a.kind === "prop")
    return b.kind === "prop" && a.subject === b.subject && a.point === b.point;
  return (
    b.kind !== "prop" &&
    a.frame === b.frame &&
    a.at.x === b.at.x &&
    a.at.y === b.at.y &&
    a.at.z === b.at.z
  );
}
