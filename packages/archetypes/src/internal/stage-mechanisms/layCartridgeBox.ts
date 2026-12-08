import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeHolster } from "../../weapons/AutoMovieArchetypeHolster";
import { CARTRIDGE_BOX_FLAP } from "./CARTRIDGE_BOX_FLAP";
import { CARTRIDGE_BOX_TINS } from "./CARTRIDGE_BOX_TINS";

/**
 * Lay the cartridge box: the box on its bottom, its back to the wearer, the
 * flap on a hinge along its back top edge, a slot per loose cartridge, and
 * the strap and belt loops at its back.
 *
 * @param builder The holster under construction.
 * @param d The drawn dimensions: the box's length, depth, thickness and the
 *   flap's width.
 * @param slots How many cartridge slots to declare.
 * @param hang The frame facing the wearer at a point, which the strap and belt
 *   loops take.
 */
export function layCartridgeBox(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeHolster.Affordance,
    AutoMovieArchetypeHolster.Dimension
  >,
  d: Readonly<Partial<Record<AutoMovieArchetypeHolster.Dimension, number>>>,
  slots: number,
  hang: (at: IAutoMovieVector3) => IAutoMovieTransform,
): void {
  // A cartridge box: the box on its bottom, its back to the wearer, the flap on a hinge along its back top edge.
  const length: number = d.length!;
  const deep: number = d.depth!;
  const thick: number = d.thickness!;
  builder.box(
    "box",
    AutoMovieEngineVector3.create(thick, deep, length),
    AutoMovieEngineVector3.create(thick / 2, deep / 2, 0),
    {
      color: "#1f1a17",
    },
  );
  builder.box(
    "lid",
    AutoMovieEngineVector3.create(thick, CARTRIDGE_BOX_FLAP.thickness, d.width!),
    AutoMovieEngineVector3.create(
      thick / 2,
      deep + CARTRIDGE_BOX_FLAP.thickness / 2,
      0,
    ),
    { color: "#1f1a17" },
  );
  builder.affordance({
    id: "lid",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, deep, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    travel: CARTRIDGE_BOX_FLAP.open,
    parts: ["lid"],
  });
  // The cartridges' places: each tin's upper parts side by side along the box, the two tins with the box's spare length shared at both ends, each part's cells filled in rows along the box and columns across it.
  const tin: number = CARTRIDGE_BOX_TINS.parts.reduce(
    (sum: number, part: { length: number }): number => sum + part.length,
    0,
  );
  const spare: number = (length - CARTRIDGE_BOX_TINS.count * tin) / 2;
  const places: IAutoMovieVector3[] = [];
  for (let t: number = 0; t < CARTRIDGE_BOX_TINS.count; t++) {
    let start: number = -length / 2 + spare + t * tin;
    for (const part of CARTRIDGE_BOX_TINS.parts) {
      for (let row: number = 0; row < part.rows; row++)
        for (let column: number = 0; column < part.columns; column++)
          places.push(
            AutoMovieEngineVector3.create(
              (thick - part.across) / 2 +
                ((column + 0.5) * part.across) / part.columns,
              deep,
              start + ((row + 0.5) * part.length) / part.rows,
            ),
          );
      start += part.length;
    }
  }
  places.slice(0, slots).forEach((at: IAutoMovieVector3, k: number): void => {
    builder.affordance({
      id: `slot${k + 1}`,
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(at),
      extent: null,
    });
  });
  builder.affordance({
    id: "strap",
    kind: "hook",
    frame: hang(AutoMovieEngineVector3.create(0, deep / 2, 0)),
    extent: null,
  });
  builder.affordance({
    id: "belt",
    kind: "hook",
    frame: hang(AutoMovieEngineVector3.create(0, deep / 2, 0)),
    extent: null,
  });
}
