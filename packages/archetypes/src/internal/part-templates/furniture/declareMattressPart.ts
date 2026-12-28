import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeMattress as Mattress } from "../../../models/furniture/AutoMovieArchetypeMattress";
import { quotient } from "../../authored-measures/quotient";
import { MATTRESS_SIZES } from "../../bed-geometry/MATTRESS_SIZES";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { catalogued } from "../mechanism/catalogued";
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
export function declareMattressPart(params: Mattress.IPartParams = {}): IAutoMoviePartAssembly {
  const { size: name, footLift, mass, squeeze, drawings, ...stated } = params;
  const { mass: usual, thickness } = Mattress.REFERENCE;
  const size = sized<Exclude<Mattress.Dimension, "mass">>(
    { ...catalogued(MATTRESS_SIZES, name).figures, thickness },
    stated,
  );
  const x: PartMeasure = times(0.5, size.width);
  const z: PartMeasure = times(0.5, size.length);
  const crease: PartMeasure = times(0.5 - FLAP, size.length);
  const section = (from: PartMeasure, to: PartMeasure, kg: number) => ({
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
      footLift === undefined
        ? { body: { solids: { mattress: section(times(-1, z), z, 1) }, sites } }
        : {
            body: { solids: { mattress: section(times(-1, z), crease, 1 - FLAP) }, sites },
            footLift: {
              // About the upper crease, so that the two sections part below it.
              joint: {
                type: "hinge",
                at: [0, size.thickness, crease],
                turn: facing("-x", "+z"),
                range: [
                  0,
                  { function: "asin", of: quotient(footLift, times(FLAP, size.length)) },
                ],
              },
              solids: { mattress: section(crease, z, FLAP) },
              sites: { frontLeftGrip: hand(1), frontRightGrip: hand(-1) },
            },
          },
    pairs: [
      ["leftSide", "rightSide"],
      ...(footLift === undefined ? [] : [["frontLeftGrip", "frontRightGrip"] as const]),
    ],
    totalKg: mass ?? usual,
    drawings,
  });
}
