import type { IAutoMovieModelAnchor } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedLead } from "../../animals/domestic/AutoMovieArchetypeQuadrupedLead";
import type { IQuadrupedFragment } from "./IQuadrupedFragment";

/**
 * A collar round the middle of the neck and a straight lead from its left side.
 *
 * The inner wall lies on the neck at the middle of each of its flat faces. The
 * lead keeps its length and runs to the animal's left, level or up to a hand.
 *
 * @param rise How far the lead's free end lies above the collar, metres.
 */
export function declareQuadrupedLead(
  lead: Readonly<AutoMovieArchetypeQuadrupedLead.IParams>,
  neckRadius: number,
  rise: number = 0,
): IQuadrupedFragment<"lead"> {
  const outer: number = neckRadius + lead.thickness;
  const from: IAutoMovieModelAnchor = {
    part: "neck",
    align: { y: "center" },
    axes: "model",
    offset: { x: outer },
  };
  return {
    parts: [
      {
        id: "collar",
        color: LEATHER,
        shape: {
          type: "tube",
          segments: 32,
          radii: "face",
          stations: [
            { y: -lead.width / 2, outer, inner: neckRadius },
            { y: lead.width / 2, outer, inner: neckRadius },
          ],
        },
      },
      {
        id: "lead",
        color: LEATHER,
        shape: {
          type: "strut",
          radius: lead.leadRadius,
          from,
          to: {
            part: "neck",
            cast: {
              from: { ...from, offset: { x: outer, y: rise } },
              toward: { x: 1, y: 0, z: 0 },
              stop: { distance: lead.leadLength, from },
            },
          },
        },
      },
    ],
    connections: [
      {
        parent: { part: "neck", align: { y: "center" } },
        child: { part: "collar" },
      },
    ],
    sites: [
      {
        id: "lead",
        kind: "rein",
        materialPart: "lead",
        symmetry: "round",
        grip: "power",
        at: {
          part: "lead",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        aperture: 2 * lead.leadRadius,
        length: lead.leadLength,
      },
    ],
    carried: { neck: ["collar", "lead"] },
  };
}

/** The collar's and the lead's leather. */
const LEATHER: string = "#645139";
