import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedMass } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { cutVectorTerms } from "./cutVectorTerms";
import { listCurveKnots } from "./listCurveKnots";
import { peakMagnitude } from "./peakMagnitude";
import { tellMass } from "./tellMass";

/**
 * Name the axles of unknown strength that a movement asks for a force.
 *
 * Such an axle was taken to pass on whatever the movement needs. The greatest force tells the
 * author what the drive or the brake would have to give. Beside a contact that no axle turns the
 * friction of that one gives it, and nothing is told. Several axles share it evenly.
 *
 * @param fall Size of the acceleration of free fall, metres per second squared.
 */
export function tellUnknownAxles(
  { phases }: Pick<AutoMovieKinematicsMassMovement.IGroup, "phases">,
  masses: readonly IAutoMovieResolvedMass[],
  fall: number,
): readonly StagedFinding[] {
  return phases.flatMap(({ phase, mass, contacts }, index) => {
    if (contacts.some(({ passes }) => !passes || passes.least || passes.most))
      return [];
    return contacts.flatMap((
      { at: { relation }, passes },
    ): readonly StagedFinding[] => {
      const { along } = passes!;
      let greatest: number = 0;
      for (const record of masses) {
        if (record.phase !== phase || !record.load) continue;
        const { force } = record.load;
        const { start, end } = record.interval;
        const cuts = [...new Set([start, end, ...listCurveKnots(force, start, end),
          ...listCurveKnots(along, start, end)])].sort((a, b) => a - b);
        for (let i = 1; i < cuts.length; ++i) {
          const span = { begin: cuts[i - 1]!, end: cuts[i]! };
          const push = cutVectorTerms(force, span);
          const axis = cutVectorTerms(along, span);
          const terms = new Array<number>(7).fill(0);
          for (const [a, one] of push.entries())
            for (const [b, two] of axis.entries())
              terms[a + b]! += AutoMovieGeometryVector3.dot(one, two);
          greatest = Math.max(greatest, peakMagnitude(terms.map((x) => ({ x, y: 0, z: 0 }))) / contacts.length);
        }
      }
      if (greatest <= ASKED * mass * fall) return [];
      const said: string = String(Number(greatest.toPrecision(3)));
      return [tellMass(
        "missing", greatest, "The strength of the axle, or a turn that is stated",
        `Nothing states what turns the round side of relation ${relation} in phase ${phase}, nor how strong its axle is. It was taken to pass on up to ${said} N along the ground.`,
        "State the turn of the axle by a base, a path, keys, a goal or a lock, or state its `strength`, 0 for one that turns freely.",
        index,
      )];
    });
  });
}

/** Part of the weight below which a force asks nothing of an axle, as its bounds are written. */
const ASKED: number = 1e-3;
