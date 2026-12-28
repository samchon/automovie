import type { AutoMovieArchetypeQuadrupedLead } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedLead";
import type { IQuadrupedFigure } from "../animal-parts/IQuadrupedFigure";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { turnAgainst } from "../animal-parts/turnAgainst";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { composedTurn } from "../part-templates/composedTurn";
import { roundRod } from "../part-templates/roundRod";
import { turnedFrame } from "../part-templates/turnedFrame";
import { QUADRUPED_LEAD_COLORS } from "../quadruped-anatomy/QUADRUPED_LEAD_COLORS";

/**
 * A collar round the neck and a straight lead from one side of it, which goes with the neck.
 *
 * The lead runs level, or up or down so that its middle is at the height of the hand.
 */
export function declareCollarFitting(
  figure: IQuadrupedFigure,
  {
    width,
    thickness,
    leadLength,
    leadRadius,
    along = 0.5,
    side = "left",
    handHeight,
    colors: own,
  }: Omit<AutoMovieArchetypeQuadrupedLead.IParams, "leadCord">,
): IQuadrupedFitting {
  const colors = { ...QUADRUPED_LEAD_COLORS, ...own };
  const { neck, neckRoot } = figure;
  const sign: 1 | -1 = side === "left" ? 1 : -1;
  const outer: IStandingBodies.Measure = M.plus(neck.radius, thickness);
  const station: IStandingBodies.Measure = M.times(along, neck.length);
  /** Degrees by which the lead climbs. */
  const climb: IStandingBodies.Measure = handHeight === undefined
    ? 0
    : M.arcsine(
        M.over(
          M.less(handHeight, M.plus(neckRoot, M.times(station, M.cosine(neck.lean)))),
          0.5 * leadLength,
        ),
      );
  const ring: IStandingBodies.Point = [M.times(sign, outer), station, 0];
  /** A turn about the model's `+Z`, told in the neck's axes. */
  const aside = (angle: IStandingBodies.Measure): IStandingBodies.Turn =>
    turnAgainst(neck.lean, turnedFrame("z", angle));
  const rope: IStandingBodies.Turn = aside(M.times(sign, M.less(climb, 90)));
  const half: IStandingBodies.Measure = M.times(0.5 * leadLength, M.sine(climb));
  const middle: IStandingBodies.Point = [
    M.plus(ring[0], M.times(sign * 0.5 * leadLength, M.cosine(climb))),
    M.plus(station, M.times(half, M.cosine(neck.lean))),
    M.times(-1, M.times(half, M.sine(neck.lean))),
  ];
  return {
    on: {
      neck: {
        solids: {
          collar: {
            shape: roundRod(width, outer, outer, neck.radius),
            at: [0, M.less(station, width / 2), 0],
            material: "leather",
            color: colors.collar,
            weight: { type: "drawing" },
          },
          lead: {
            shape: roundRod(leadLength, leadRadius),
            at: ring,
            turn: rope,
            material: "leather",
            color: colors.lead,
            weight: { type: "drawing" },
          },
        },
        sites: {
          lead: {
            at: middle,
            // `+Y` up and `+X` along the lead, away from the neck.
            turn: composedTurn(
              aside(M.times(sign, climb)),
              sign > 0 ? PART_FRAMES.IDENTITY : PART_FRAMES.TURN_180_Y,
            ),
            surface: { type: "span", length: leadLength, radius: leadRadius },
          },
          leadRing: { at: ring, turn: aside(0), surface: { type: "point" } },
        },
      },
    },
  };
}
