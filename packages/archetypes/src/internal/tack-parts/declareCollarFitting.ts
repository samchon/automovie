import type { AutoMovieArchetypeQuadrupedLead } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedLead";
import type { IQuadrupedFigure } from "../animal-parts/IQuadrupedFigure";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { splayedFrame } from "../part-templates/splayedFrame";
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
  const outer: IStandingBodies.Measure = MEASURE.plus(neck.radius, thickness);
  const station: IStandingBodies.Measure = MEASURE.times(along, neck.length);
  /** Degrees by which the lead climbs. */
  const climb: IStandingBodies.Measure = handHeight === undefined
    ? 0
    : MEASURE.arcsine(
        MEASURE.over(
          MEASURE.less(handHeight, MEASURE.plus(neckRoot, MEASURE.times(station, MEASURE.cosine(neck.lean)))),
          MEASURE.times(0.5, leadLength),
        ),
      );
  const ring: IStandingBodies.Point = [MEASURE.times(sign, outer), station, 0];
  const upright = MEASURE.times(-1, neck.lean);
  return {
    on: {
      neck: {
        solids: {
          collar: {
            shape: roundRod(width, outer, outer, neck.radius),
            at: [0, MEASURE.less(station, MEASURE.times(0.5, width)), 0],
            material: "leather",
            color: colors.collar,
            weight: { type: "drawing" },
          },
          lead: {
            shape: roundRod(leadLength, leadRadius),
            at: ring,
            turn: splayedFrame(upright, MEASURE.times(sign, MEASURE.less(climb, 90))),
            material: "leather",
            color: colors.lead,
            weight: { type: "drawing" },
            sites: {
              lead: {
                at: [0, MEASURE.times(0.5, leadLength), 0],
                turn: {
                  turns: [
                    { axis: "z", degrees: MEASURE.times(sign, 90) },
                    { axis: "y", degrees: sign > 0 ? 0 : 180 },
                  ],
                },
                holds: { turnX: { type: "open" } },
                surface: { type: "span", length: leadLength, radius: leadRadius },
              },
            },
          },
        },
        sites: {
          leadRing: { at: ring, turn: turnedFrame("x", upright), holds: {}, surface: { type: "point" } },
        },
      },
    },
  };
}
