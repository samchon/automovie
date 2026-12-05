import type { IAutoMovieHumanConicLoft, IAutoMovieHumanF1 } from "@automovie/interface";
import type { AutoMovieHumanF1SourceScope } from "../../../generation/AutoMovieHumanF1SourceScope";
import { HUMAN_F1_ARM_TO_MM } from "./HUMAN_F1_ARM_TO_MM";
import { humanF1SourceScopeResolve } from "../f1-source-scope/humanF1SourceScopeResolve";


/**
 * The largest turn of a limb's ring between two neighbouring phases, radians
 * (`AutoMovieHumanConicLoft.IFamily.turn`); a limb absent here keeps uniform
 * phases. The leg's 160 uniform phases, set by the thigh's girth, turned by
 * up to 0.83 rad each round the forefoot's outer edge and up to 0.94 at the
 * ankle (the lofted rings read every millimetre of station), and the outer
 * edge of the forefoot showed as level stripes, the phases' facets; they went
 * with phases 2 mm apart everywhere. Spaced so that no ring turns by more
 * than 0.2 rad between two phases, the leg takes 360 phases, most of them
 * round the foot's edges, and its rings, read every millimetre, turn by at
 * most 0.37 rad on the forefoot. The arm's 104 uniform phases, set by the
 * shoulder's girth, stood as flat strips 2.7 mm wide down the hand's ulnar
 * edge, a row of terraces on `hand.left` (px 440..520 x 480..600) that stayed
 * with every net of the hand taken off; at 0.2 rad (312 phases) faint ones
 * stayed, and at 0.1 (568) they are gone.
 */
const PHASE_TURN: { arm?: number; leg?: number } = { arm: 0.1, leg: 0.2 };

const TRUNK_PHASE: number = 0.016;

/**
 * The nose's largest phase step, radians (`IFamily.phase`): the column of its
 * finest net as it was last accepted, `nose.under` at 39 columns over its
 * window of 2.0416 to 4.2416 rad, which gave the nose 104 phases. That net is
 * stored at 21 columns now (issue #3197, stage B2), and the nose's phases
 * would have followed it down to 64. Tessellation, not shape.
 */
const NOSE_PHASE: number = (4.2416 - 2.0416) / (39 - 3);

/**
 * Exact production family cap/clock scope and kept wall interval, before
 * lofting.
 */
export function humanF1SourceScope(
  placed: IAutoMovieHumanF1.IAssembly,
  name: keyof IAutoMovieHumanF1.IAssembly["body"],
): AutoMovieHumanF1SourceScope.IResult {
  const family: IAutoMovieHumanConicLoft.IFamily = placed.body[name];
  if (name === "arm")
    return humanF1SourceScopeResolve(family, {
      kind: "arm",
      until: placed.station(family.name, HUMAN_F1_ARM_TO_MM),
      ...(PHASE_TURN.arm === undefined ? {} : { turn: PHASE_TURN.arm }),
    });
  if (name === "hand" || name === "leg")
    return humanF1SourceScopeResolve(family, {
      kind: name,
      ...(PHASE_TURN[name === "hand" ? "arm" : "leg"] === undefined
        ? {}
        : { turn: PHASE_TURN[name === "hand" ? "arm" : "leg"] }),
    });
  if (name === "trunk" || name === "nose")
    return humanF1SourceScopeResolve(family, {
      kind: name,
      phase: name === "trunk" ? TRUNK_PHASE : NOSE_PHASE,
    });
  return humanF1SourceScopeResolve(family, { kind: name });
}
