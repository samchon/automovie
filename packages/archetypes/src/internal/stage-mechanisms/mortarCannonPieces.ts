import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { CANNON_PIECES_ESTIMATES } from "./CANNON_PIECES_ESTIMATES";
import { CANNON_PIECES_MORTAR_ELEVATION } from "./CANNON_PIECES_MORTAR_ELEVATION";
import type { CannonPiecesBuilder } from "./CannonPiecesBuilder";
import type { CannonPiecesDrawn } from "./CannonPiecesDrawn";

/**
 * Lay a mortar on its bed, its tube fixed at 45 degrees.
 *
 * @param builder The cannon under construction.
 * @param d The cannon's dimensions.
 */
export function mortarCannonPieces(
  builder: CannonPiecesBuilder,
  d: CannonPiecesDrawn,
): void {
  const width: number = d.bedWidth!;
  const height: number = width * CANNON_PIECES_ESTIMATES.bed;
  const pivot: IAutoMovieVector3 = AutoMovieCoreVector3.create(
    0,
    height + width * CANNON_PIECES_ESTIMATES.mortar,
    0,
  );
  const length: number = d.length!;
  const outer: number = (d.bore! / 2) * CANNON_PIECES_ESTIMATES.tube;
  const angle: number = CANNON_PIECES_MORTAR_ELEVATION *
    AutoMovieArchetypeUnits.DEGREE;
  const along: IAutoMovieVector3 = AutoMovieCoreVector3.create(
    0,
    Math.sin(angle),
    Math.cos(angle),
  );
  const muzzle: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    pivot,
    AutoMovieCoreVector3.scale(along, length / 2),
  );
  const breech: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    pivot,
    AutoMovieCoreVector3.scale(along, length / 2),
  );
  builder.box(
    "bed",
    AutoMovieCoreVector3.create(width, height, d.bedLength!),
    AutoMovieCoreVector3.create(0, height / 2, 0),
    {
      color: "#6b5a3e",
    },
  );
  builder.rod("tube", outer, breech, muzzle, { color: "#3f4246" });
  builder.affordance({
    id: "muzzle",
    kind: "socket",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      muzzle,
      along,
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  builder.affordance({
    id: "vent",
    kind: "socket",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.add(
        breech,
        AutoMovieCoreVector3.scale(
          along,
          length * CANNON_PIECES_ESTIMATES.vent,
        ),
      ),
      AutoMovieCoreVector3.create(0, Math.cos(angle), -Math.sin(angle)),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
  });
}
