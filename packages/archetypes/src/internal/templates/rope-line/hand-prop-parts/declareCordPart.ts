import { ROPE_LINE_REFERENCE } from "./ROPE_LINE_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeRopeLine } from "../../../../templates/props/AutoMovieArchetypeRopeLine";
import { scaled } from "../authored-measures/scaled";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { pieceLeaf } from "../object-parts/pieceLeaf";
import { placedPort } from "../object-parts/placedPort";
import { spanning } from "../part-templates/spanning";

type Measure = IObjectPart.Measure;

const { times } = MEASURE;

/**
 * A line straight on the floor along `X`. Each end has its hold and a port of the same
 * name, which looks out of the line, so that a plug or a device can be joined there.
 */
export function declareCordPart(
  params: AutoMovieArchetypeRopeLine.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeRopeLine.REFERENCE = ROPE_LINE_REFERENCE;
  const { id: _, ...usual } = reference[params.model ?? "rope"];
  const length: Measure = params.length ?? usual.length;
  const diameter: Measure = params.diameter ?? usual.diameter;
  const radius: Measure = times(0.5, diameter);
  const end = (sign: 1 | -1): IObjectPart.Point => [times(scaled<never>(0.5, sign), length), radius, 0];
  const hold = (sign: 1 | -1): IObjectPart.ISite => ({
    at: end(sign),
    ...(sign === -1 ? { turn: OBJECT_TURNS.TURN_180_Y } : {}),
    surface: { type: "span", length: diameter, radius },
    matter: "fabric",
  });
  const line = pieceLeaf({
    shape: { ...spanning(end(-1), end(1)), radius },
    matter: "fabric",
    kg: times(length, params.linearMass ?? usual.linearMass),
    sites: { firstEnd: hold(1), secondEnd: hold(-1) },
    yields: params.matter && { type: "cord", matter: params.matter },
  }, false);
  const ports = {
    firstEnd: AutoMovieArchetypePart.ref("line", "firstEnd"),
    secondEnd: AutoMovieArchetypePart.ref("line", "secondEnd"),
  };
  // A fixed join to an enclosing frame would pin the middle of a loose cord.
  return AutoMovieArchetypePart.assemble({
    base: "line",
    uses: {
      line: AutoMovieArchetypePart.use({
        ...line,
        ports: {
          ...line.ports,
          firstEnd: placedPort({ at: end(1), turn: OBJECT_TURNS.Y_TO_POS_X_ROLL }),
          secondEnd: placedPort({ at: end(-1), turn: OBJECT_TURNS.Y_TO_NEG_X_ROLL }),
        },
      }),
    },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("line", "base"), ...ports },
    sites: ports,
    controls: {},
  });
}
