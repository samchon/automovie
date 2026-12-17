import type { IAutoMovieModelAnchor } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedLead } from "../../animals/domestic/AutoMovieArchetypeQuadrupedLead";
import type { IQuadrupedFragment } from "./IQuadrupedFragment";

/**
 * A collar round the middle of the neck and a straight lead from its left side.
 *
 * The inner wall lies on the neck at the middle of each of its flat faces. The
 * lead keeps its length and runs to the animal's left, level or up to a hand.
 *
 * @param hand The height above the floor at which the lead's middle lies in a
 *   hand, metres. Absent, the lead runs level.
 */
export function declareQuadrupedLead(
  lead: Readonly<AutoMovieArchetypeQuadrupedLead.IParams>,
  neckRadius: number,
  hand?: number,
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
            ...from,
            ...(hand === undefined
              ? {}
              : {
                  until: {
                    about: { x: 0, y: 0, z: 1 },
                    point: { x: lead.leadLength / 2, y: 0, z: 0 },
                    plane: { part: null, offset: { y: hand } },
                  },
                }),
            reach: { x: lead.leadLength },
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
