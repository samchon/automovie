import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeLectern as Lectern } from "../../../models/furniture/AutoMovieArchetypeLectern";
import { LECTERN_DRAW } from "../../table-geometry/LECTERN_DRAW";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { boxSolid } from "../mechanism/boxSolid";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { edgeContact } from "../mechanism/edgeContact";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";

/**
 * Declare a hollow cabinet under a reading surface that falls toward the speaker.
 *
 * The four cabinet panels are cut to the same slope as the underside of the reading board.
 */
export function declareLecternPart(params: Lectern.IPartParams = {}): IAutoMoviePartAssembly {
  const { mass, drawings, ...stated } = params;
  const { mass: usual, ...reference } = Lectern.REFERENCE;
  const size = sized<keyof typeof stated>(reference, stated);
  const kg = mass ?? usual;
  return declareDrawnPart<Lectern.Dimension>(
    LECTERN_DRAW,
    { ...size, mass: kg },
    (dimensions) => cabinet(dimensions, kg, drawings),
  );
}

function cabinet(
  size: Readonly<Record<Lectern.Dimension, PartMeasure>>,
  kg: number | undefined,
  drawings: Lectern.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const { width, depth, height, slope, slab, panel, run, seat, rise } = size;
  const sine: PartMeasure = { function: "sin", of: slope };
  const cosine: PartMeasure = { function: "cos", of: slope };
  const along = (length: PartMeasure, way: PartMeasure): PartMeasure => ({
    operator: "*",
    left: length,
    right: way,
  });
  const x: PartMeasure = times(0.5, width);
  const z: PartMeasure = times(0.5, run);
  // The upper rear edge of the slab stands at the height, over the rear edge of the cabinet.
  const back: PartMeasure = minus(height, seat);
  const front: PartMeasure = minus(back, rise);
  /** A point of the slab by its way down the slope and out of its lower face. */
  const on = (down: PartMeasure, out: PartMeasure): PartPoint => [
    0,
    plus(minus(back, along(down, sine)), along(out, cosine)),
    plus(plus(times(-1, z), along(down, cosine)), along(out, sine)),
  ];
  const turn = tilted("x", slope);
  const fall: PartMeasure = along(panel, { function: "tan", of: slope });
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
          surface: boxSolid(
            "oak",
            [width, slab, depth],
            on(times(0.5, depth), times(0.5, slab)),
            { turn, ...heft(3.5) },
          ),
        },
        sites: {
          top: padContact([width, depth], on(times(0.5, depth), slab), turn),
          face: edgeContact(width, on(depth, slab), turn),
        },
      },
    },
    totalKg: kg,
    drawings,
  });
}
