import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeLectern as Lectern } from "../../../models/furniture/AutoMovieArchetypeLectern";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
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
 * Its sides end level with the lower edge of the surface, and the back reaches the upper one.
 */
export function declareLecternPart(params: Lectern.IPartParams = {}): IAutoMoviePartAssembly {
  const { mass, drawings, ...stated } = params;
  const { mass: usual, ...reference } = Lectern.REFERENCE;
  const size = sized<keyof typeof stated>(reference, stated);
  const { width, depth, height, slope, slab, panel } = size;
  const sine: PartMeasure = { function: "sin", of: slope };
  const cosine: PartMeasure = { function: "cos", of: slope };
  const along = (length: PartMeasure, way: PartMeasure): PartMeasure => ({
    operator: "*",
    left: length,
    right: way,
  });
  const run: PartMeasure = along(depth, cosine);
  const x: PartMeasure = times(0.5, width);
  const z: PartMeasure = times(0.5, run);
  // The upper rear edge of the slab stands at the height, over the rear edge of the cabinet.
  const back: PartMeasure = minus(height, along(slab, cosine));
  const front: PartMeasure = minus(back, along(depth, sine));
  /** A point of the slab by its way down the slope and out of its lower face. */
  const on = (down: PartMeasure, out: PartMeasure): PartPoint => [
    0,
    plus(minus(back, along(down, sine)), along(out, cosine)),
    plus(plus(times(-1, z), along(down, cosine)), along(out, sine)),
  ];
  const turn = tilted("x", slope);
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          sideLeft: blockSolid("oak", [minus(x, panel), 0, times(-1, z)], [x, front, z], heft(4)),
          sideRight: blockSolid(
            "oak",
            [times(-1, x), 0, times(-1, z)],
            [plus(times(-1, x), panel), front, z],
            heft(4),
          ),
          back: blockSolid(
            "oak",
            [minus(panel, x), 0, times(-1, z)],
            [minus(x, panel), back, plus(times(-1, z), panel)],
            heft(6),
          ),
          front: blockSolid(
            "oak",
            [minus(panel, x), 0, minus(z, panel)],
            [minus(x, panel), front, z],
            heft(5),
          ),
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
    totalKg: mass ?? usual,
    drawings,
  });
}
