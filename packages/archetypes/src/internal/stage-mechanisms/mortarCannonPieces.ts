import { AutoMovieEngineVector3 } from "@automovie/engine";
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
export function mortarCannonPieces(builder: CannonPiecesBuilder, d: CannonPiecesDrawn): void {
  const width: number = d.bedWidth!;
  const height: number = width * CANNON_PIECES_ESTIMATES.bed;
  const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    height + width * CANNON_PIECES_ESTIMATES.mortar,
    0,
  );
  const length: number = d.length!;
  const outer: number = (d.bore! / 2) * CANNON_PIECES_ESTIMATES.tube;
  const angle: number = CANNON_PIECES_MORTAR_ELEVATION * AutoMovieArchetypeUnits.DEGREE;
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    Math.sin(angle),
    Math.cos(angle),
  );
  const muzzle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    pivot,
    AutoMovieEngineVector3.scale(along, length / 2),
  );
  const breech: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    pivot,
    AutoMovieEngineVector3.scale(along, length / 2),
  );
  builder.box(
    "bed",
    AutoMovieEngineVector3.create(width, height, d.bedLength!),
    AutoMovieEngineVector3.create(0, height / 2, 0),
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
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  builder.affordance({
    id: "vent",
    kind: "socket",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.add(
        breech,
        AutoMovieEngineVector3.scale(
          along,
          length * CANNON_PIECES_ESTIMATES.vent,
        ),
      ),
      AutoMovieEngineVector3.create(0, Math.cos(angle), -Math.sin(angle)),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
}
