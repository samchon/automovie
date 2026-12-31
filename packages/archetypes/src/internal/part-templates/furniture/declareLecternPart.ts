import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeLectern } from "../../../models/furniture/AutoMovieArchetypeLectern";
import { LECTERN_DRAW } from "../../table-geometry/LECTERN_DRAW";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { boxSolid } from "../mechanism/boxSolid";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { edgeContact } from "../mechanism/edgeContact";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";

type Dimension = AutoMovieArchetypeLectern.Dimension | "fall";

/**
 * Declare a hollow cabinet under a reading surface that falls toward the speaker.
 *
 * The four cabinet panels are cut to the same slope as the underside of the reading board.
 */
export function declareLecternPart(params: AutoMovieArchetypeLectern.IPartParams = {}): IAutoMoviePartAssembly {
  const { mass, drawings, ...stated } = params;
  const { mass: usual, ...reference } = AutoMovieArchetypeLectern.REFERENCE;
  const size = sized<keyof typeof stated>(reference, stated);
  const kg = mass ?? usual;
  return declareDrawnPart<Dimension>(
    {
      ...LECTERN_DRAW,
      units: { ...LECTERN_DRAW.units, fall: "m" },
      laws: {
        ...LECTERN_DRAW.laws,
        // The cut across one vertical board is measured from the upright.
        fall: { type: "run", rise: "panel", angle: "pitch" },
      },
    },
    { ...size, mass: kg },
    (dimensions) => cabinet(dimensions, kg, drawings),
  );
}

function cabinet(
  size: Readonly<Record<Dimension, PartMeasure>>,
  kg: number | undefined,
  drawings: AutoMovieArchetypeLectern.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const { width, depth, height, slope, slab, panel, run, seat, rise, fall } = size;
  const x: PartMeasure = times(0.5, width);
  const z: PartMeasure = times(0.5, run);
  // The upper rear edge of the slab stands at the height, over the rear edge of the cabinet.
  const back: PartMeasure = minus(height, seat);
  const front: PartMeasure = minus(back, rise);
  const halfDepth = times(0.5, depth);
  const halfSlab = times(0.5, slab);
  const turn = tilted("x", slope);
  const rear: PartMeasure = times(-1, z);
  const right: PartMeasure = times(-1, x);
  const insideLeft: PartMeasure = minus(x, panel);
  const insideRight: PartMeasure = plus(right, panel);
  const board = (
    lo: PartMeasure,
    hi: PartMeasure,
    from: PartMeasure,
    to: PartMeasure,
    high: PartMeasure,
    low: PartMeasure,
    share: number,
  ): IPartSolid => ({
    material: "oak",
    at: [0, 0, 0],
    ...heft(share),
    shape: {
      type: "loft",
      outer: [
        [{ x: lo, y: 0, z: from }, { x: hi, y: 0, z: from },
          { x: hi, y: high, z: from }, { x: lo, y: high, z: from }],
        [{ x: lo, y: 0, z: to }, { x: hi, y: 0, z: to },
          { x: hi, y: low, z: to }, { x: lo, y: low, z: to }],
      ],
    },
  });
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          sideLeft: board(insideLeft, x, rear, z, back, front, 4),
          sideRight: board(right, insideRight, rear, z, back, front, 4),
          back: board(insideRight, insideLeft, rear, plus(rear, panel), back, minus(back, fall), 6),
          front: board(insideRight, insideLeft, minus(z, panel), z, plus(front, fall), front, 5),
          surface: {
            ...boxSolid("oak", [width, slab, depth], [0, back, rear], { turn, ...heft(3.5) }),
            origin: [0, times(-1, halfSlab), times(-1, halfDepth)],
            sites: {
              top: padContact([width, depth], [0, halfSlab, 0], facing("+y")),
              face: edgeContact(width, [0, halfSlab, halfDepth], facing("+y")),
            },
          },
        },
      },
    },
    totalKg: kg,
    drawings,
  });
}
