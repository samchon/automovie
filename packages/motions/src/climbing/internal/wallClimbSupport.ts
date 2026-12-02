import type {
  IAutoMovieMotionHumanClimbLadder,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionHumanWallClimb,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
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
  // The holds by place in `LIMBS`, each with its identity written once, when
  // the hold is taken.
  type Taken = { hold: IAutoMovieMotionHumanWallClimb.IHold; id: string };
  function take(hold: IAutoMovieMotionHumanWallClimb.IHold | undefined): Taken | undefined {
    return hold === undefined ? undefined : { hold, id: holdIdentity(hold) };
  }
  function stance(
    holds: readonly (Taken | undefined)[],
    move?: IAutoMovieMotionHumanWallClimb.IMove,
  ): IAutoMovieMotionHumanSupport.IStance {
    const contacts: IAutoMovieMotionHumanSupport.IContact[] = [];
    for (const [place, limb] of LIMBS.entries()) {
      const taken: Taken | undefined = holds[place];
      if (taken === undefined) continue;
      const other: IAutoMovieMotionHumanClimbLadder.Limb | undefined =
        LIMBS.slice(0, place).find(
          (
            _: IAutoMovieMotionHumanClimbLadder.Limb,
            earlier: number,
          ): boolean =>
            holds[earlier] !== undefined && holds[earlier]!.id === taken.id,
        );
      if (other !== undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: move === undefined ? "start" : "moves",
          value: taken.hold,
          reason: `${limb} and ${other} cannot occupy the same wall hold`,
          fix: "release the occupied hold before assigning it to another limb",
        });
      contacts.push({
        part: limb,
        kind: place < 2 ? "grip" : "bear",
        target: taken.hold,
      });
    }
    return {
      contacts,
      ...(move?.duration === undefined ? {} : { duration: move.duration }),
      ...(move?.event === undefined ? {} : { event: move.event }),
      ...(move?.turn === undefined ? {} : { turn: move.turn }),
    };
  }
  let holds: (Taken | undefined)[] = LIMBS.map(
    (limb: IAutoMovieMotionHumanClimbLadder.Limb): Taken | undefined =>
      take(route.start[limb]),
  );
  const stances: IAutoMovieMotionHumanSupport.IStance[] = [stance(holds)];
  for (const move of route.moves) {
    // The authored limb is resolved to its place once, here.
    const place: number = LIMBS.indexOf(move.limb);
    if (move.to === null) {
      if (holds.some((held: Taken | undefined): boolean => held === undefined))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "moves",
          value: move.limb,
          feasible: null,
          reason: "a wall-climb release must leave three contacts",
          fix: "acquire a hold with the free limb before releasing another",
        });
      holds = holds.map((held: Taken | undefined, i: number) =>
        i === place ? undefined : held,
      );
    } else {
      const next: Taken | undefined = take(move.to);
      holds = holds.map((held: Taken | undefined, i: number) =>
        i === place ? next : held,
      );
    }
    stances.push(stance(holds, move));
  }
  return { stances };
}

/*
 * The hands and feet, in a fixed traversal order for each stance.
 */
const LIMBS: readonly IAutoMovieMotionHumanClimbLadder.Limb[] = [
  "leftHand",
  "rightHand",
  "leftFoot",
  "rightFoot",
];

/*
 * Equality of one authored hold location before a scene resolves its frame.
 * Parameter target: The named prop point or explicit point in its authored frame.
 * Returns: The identity used to detect simultaneous claims to one location.
 */
function holdIdentity(target: IAutoMovieMotionHumanWallClimb.IHold): string {
  return target.kind === "prop"
    ? JSON.stringify(["prop", target.subject, target.point])
    : JSON.stringify([target.frame, target.at.x, target.at.y, target.at.z]);
}
