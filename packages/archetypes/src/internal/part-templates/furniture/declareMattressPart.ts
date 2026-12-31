import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeMattress } from "../../../models/furniture/AutoMovieArchetypeMattress";
import { MATTRESS_SIZES } from "../../bed-geometry/MATTRESS_SIZES";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { bedContacts } from "./bedContacts";

/** The share of the length that turns up with the foot edge, an estimate. */
const FLAP: number = 0.4;

/** Metres from the side and from the foot end to the middle of a hand under a corner, chosen. */
const INSET = { side: 0.25, end: 0.05 } as const;

/** The breadth of a flat hand, metres, an estimate. */
const HAND: number = 0.1;

/** Declare a loose mattress on the floor, whose foot section turns up where a lift is stated. */
export function declareMattressPart(params: AutoMovieArchetypeMattress.IPartParams = {}): IAutoMoviePartAssembly {
  const { size: name, footLift } = params;
  const { thickness } = AutoMovieArchetypeMattress.REFERENCE;
  const size = sized<Exclude<AutoMovieArchetypeMattress.Dimension, "mass">>(
    { ...MATTRESS_SIZES[name ?? "single"].figures, thickness },
    { width: params.width, length: params.length, thickness: params.thickness },
  );
  if (footLift === undefined) return buildMattress(size, params);
  return declareDrawnPart<"length" | "width" | "thickness" | "flap" | "rise" | "run" | "limit">({
    family: "mattress",
    units: {
      length: "m", width: "m", thickness: "m", flap: "m", rise: "m", run: "m", limit: "degrees",
    },
    laws: {
      flap: { operator: "*", left: FLAP, right: { dimension: "length" } },
      run: { type: "offset", distance: "flap", perpendicular: "rise", sense: "positive" },
      limit: { type: "inclination", rise: "rise", run: "run" },
    },
  }, { ...size, rise: footLift }, (drawn) => buildMattress(drawn, params, drawn.limit));
}

function buildMattress(
  size: Readonly<Record<"width" | "length" | "thickness", PartMeasure>>,
  { squeeze, mass, drawings }: AutoMovieArchetypeMattress.IPartParams,
  limit?: PartMeasure,
): IAutoMoviePartAssembly {
  const x: PartMeasure = times(0.5, size.width);
  const z: PartMeasure = times(0.5, size.length);
  const crease: PartMeasure = times(minus(0.5, FLAP), size.length);
  const section = (from: PartMeasure, to: PartMeasure, kg: PartMeasure) => ({
    ...blockSolid(
      "polyurethaneFoam",
      [times(-1, x), 0, from],
      [x, size.thickness, to],
      heft(kg),
    ),
    ...(squeeze === undefined ? {} : { yields: squeeze }),
  });
  const hand = (sign: 1 | -1) =>
    padContact(
      [HAND, HAND],
      [times(sign, minus(x, INSET.side)), 0, minus(z, INSET.end)],
      facing("-y", "-z"),
    );
  const sites = bedContacts(size.width, size.length, size.thickness);
  return declareMechanismPart({
    members:
      limit === undefined
        ? { body: { solids: { mattress: section(times(-1, z), z, 1) }, sites } }
        : {
            body: { solids: { mattress: section(times(-1, z), crease, minus(1, FLAP)) }, sites },
            footLift: {
              // About the upper crease, so that the two sections part below it.
              joint: {
                type: "hinge",
                at: [0, size.thickness, crease],
                turn: facing("-x", "+z"),
                range: [0, limit],
              },
              solids: { mattress: section(crease, z, FLAP) },
              sites: { frontLeftGrip: hand(1), frontRightGrip: hand(-1) },
            },
          },
    pairs: [
      ["leftSide", "rightSide"],
      ...(limit === undefined ? [] : [["frontLeftGrip", "frontRightGrip"] as const]),
    ],
    totalKg: mass ?? AutoMovieArchetypeMattress.REFERENCE.mass,
    drawings,
  });
}
