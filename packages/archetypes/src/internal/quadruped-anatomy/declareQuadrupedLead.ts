import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedLead } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedLead";
import { MEASURE } from "../authored-measures/MEASURE";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { weighedCordOf } from "../yielding-parts/weighedCordOf";
import type { IQuadrupedFragment } from "./IQuadrupedFragment";
import { QUADRUPED_LEAD_COLORS } from "./QUADRUPED_LEAD_COLORS";

/**
 * A collar round the neck and a straight lead from one side of it.
 *
 * The neck's radius is the `neckRadius` of the animal's draw. The inner wall lies
 * on the neck at the middle of each of its flat faces. The lead keeps its length
 * and runs aside, level or up or down to a hand. With its author's
 * `leadCord` it is a limp cord, fast to the collar.
 */
export function declareQuadrupedLead(
  lead: Readonly<AutoMovieArchetypeQuadrupedLead.IParams>,
): IQuadrupedFragment<"lead" | "leadRing"> {
  const { handHeight: hand, along = 0.5, side = "left" } = lead;
  const across: 1 | -1 = side === "left" ? 1 : -1;
  const place = { y: { share: along } } as const;
  const colors = { ...QUADRUPED_LEAD_COLORS, ...lead.colors };
  const neckRadius = quantity("neckRadius");
  const outer = sum(neckRadius, lead.thickness);
  const half = MEASURE.times(0.5, lead.width);
  const behind = MEASURE.times(-1, half);
  const from: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string> = {
    part: "neck",
    align: place,
    axes: "model",
    offset: { x: scaled(across, outer) },
  };
  return {
    parts: [
      {
        id: "collar",
        color: colors.collar,
        shape: {
          type: "tube",
          radii: "face",
          stations: [
            { y: behind, outer, inner: neckRadius },
            { y: half, outer, inner: neckRadius },
          ],
        },
      },
      {
        id: "lead",
        color: colors.lead,
        ...weighedCordOf(lead.leadCord, ["leadRing"]),
        shape: {
          type: "strut",
          radius: lead.leadRadius,
          from,
          to: {
            ...from,
            ...(hand === undefined
              ? {}
              : {
                  until: {
                    about: { x: 0, y: 0, z: across },
                    point: {
                      x: MEASURE.times(0.5, MEASURE.times(across, lead.leadLength)),
                      y: 0,
                      z: 0,
                    },
                    plane: { part: null, offset: { y: hand } },
                    within: { min: -90, max: 90 },
                  },
                }),
            reach: { x: MEASURE.times(across, lead.leadLength) },
          },
        },
      },
    ],
    connections: [
      {
        parent: { part: "neck", align: place },
        child: { part: "collar" },
      },
    ],
    fits: [{ parts: ["collar", "lead"], depth: lead.leadRadius }],
    sites: [
      {
        id: "lead",
        materialPart: "lead",
        symmetry: "round",
        at: {
          part: "lead",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        aperture: { part: "lead" },
        length: lead.leadLength,
      },
      { id: "leadRing", at: from },
    ],
    carried: { neck: ["collar", "lead"] },
  };
}
