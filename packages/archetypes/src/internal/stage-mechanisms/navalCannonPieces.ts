import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { CannonPiecesBuilder } from "./CannonPiecesBuilder";
import type { CannonPiecesDrawn } from "./CannonPiecesDrawn";
import { CANNON_PIECES_ESTIMATES } from "./CANNON_PIECES_ESTIMATES";
import type { IArchetypeBuilderTypesOptions } from "../model-assembly/IArchetypeBuilderTypesOptions";

/**
 * Lay a naval gun on its four-truck carriage.
 *
 * @param builder The cannon under construction.
 * @param d The cannon's dimensions.
 */
export function navalCannonPieces(builder: CannonPiecesBuilder, d: CannonPiecesDrawn): void {
  const c: typeof CANNON_PIECES_ESTIMATES.carriage = CANNON_PIECES_ESTIMATES.carriage;
  const iron: IArchetypeBuilderTypesOptions = { color: "#3f4246" };
  const wood: IArchetypeBuilderTypesOptions = { color: "#6b5a3e" };
  const fore: number = d.frontWheelDiameter! / 2;
  const hind: number = d.wheelDiameter! / 2;
  const deck: number = Math.max(fore, hind);
  const axis: number = deck + c.height;
  const length: number = d.length!;
  const outer: number = (d.bore! / 2) * CANNON_PIECES_ESTIMATES.tube;
  const trunnions: number = -length * CANNON_PIECES_ESTIMATES.trunnion;
  const muzzle: number = trunnions + length / 2 + length * CANNON_PIECES_ESTIMATES.trunnion;
  const breech: number = muzzle - length;
  builder.box(
    "carriage",
    AutoMovieEngineVector3.create(c.width, c.height, c.length),
    AutoMovieEngineVector3.create(0, deck + c.height / 2, 0),
    wood,
  );
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    builder.rod(
      `truck-fore-${side}`,
      fore,
      AutoMovieEngineVector3.create(
        (sign * c.width) / 2,
        fore,
        (c.length * c.trucks) / 2,
      ),
      AutoMovieEngineVector3.create(
        sign * (c.width / 2 + outer / 2),
        fore,
        (c.length * c.trucks) / 2,
      ),
      wood,
    );
    builder.rod(
      `truck-hind-${side}`,
      hind,
      AutoMovieEngineVector3.create(
        (sign * c.width) / 2,
        hind,
        (-c.length * c.trucks) / 2,
      ),
      AutoMovieEngineVector3.create(
        sign * (c.width / 2 + outer / 2),
        hind,
        (-c.length * c.trucks) / 2,
      ),
      wood,
    );
  }
  builder.rod(
    "tube",
    outer,
    AutoMovieEngineVector3.create(0, axis, breech),
    AutoMovieEngineVector3.create(0, axis, muzzle),
    iron,
  );
  builder.affordance({
    id: "elevation",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, axis, trunnions),
      AutoMovieEngineVector3.create(-1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    travel: CANNON_PIECES_ESTIMATES.elevation,
    reverse: CANNON_PIECES_ESTIMATES.depression,
    parts: ["tube"],
  });
  builder.affordance({
    id: "muzzle",
    kind: "socket",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, axis, muzzle),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    rides: "elevation",
  });
  builder.affordance({
    id: "vent",
    kind: "socket",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        axis + outer,
        breech + length * CANNON_PIECES_ESTIMATES.vent,
      ),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    rides: "elevation",
  });
}
