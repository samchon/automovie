import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IArchetypeBuilderTypesOptions } from "../model-assembly/IArchetypeBuilderTypesOptions";
import { CANNON_PIECES_ESTIMATES } from "./CANNON_PIECES_ESTIMATES";
import type { CannonPiecesBuilder } from "./CannonPiecesBuilder";
import type { CannonPiecesDrawn } from "./CannonPiecesDrawn";

/**
 * Lay a swivel gun: its pin standing in a socket at the origin, the Y-shaped
 * yoke on it, the tube on the yoke's arms and the tiller behind the breech.
 * The `traverse` hinge turns the pin about the vertical, and the `elevation`
 * hinge, riding it, tilts the tube on the arms: a hinge riding a hinge, so
 * the gun pans and tilts.
 *
 * @param builder The cannon under construction.
 * @param d The cannon's dimensions.
 */
export function swivelCannonPieces(builder: CannonPiecesBuilder, d: CannonPiecesDrawn): void {
  const e: typeof CANNON_PIECES_ESTIMATES.swivel = CANNON_PIECES_ESTIMATES.swivel;
  const iron: IArchetypeBuilderTypesOptions = { color: "#3f4246" };
  const length: number = d.length!;
  const outer: number = (d.bore! / 2) * CANNON_PIECES_ESTIMATES.tube;
  const axis: number = e.pin + e.arm;
  builder.rod(
    "pin",
    outer / 2,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, e.pin, 0),
    iron,
  );
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const)
    builder.rod(
      `yoke-${side}`,
      outer / 4,
      AutoMovieEngineVector3.create(0, e.pin, 0),
      AutoMovieEngineVector3.create((sign * e.spread) / 2, axis, 0),
      iron,
    );
  builder.rod(
    "tube",
    outer,
    AutoMovieEngineVector3.create(0, axis, -length / 2),
    AutoMovieEngineVector3.create(0, axis, length / 2),
    { color: "#8c6a3a" },
  );
  builder.rod(
    "tiller",
    outer / 3,
    AutoMovieEngineVector3.create(0, axis, -length / 2),
    AutoMovieEngineVector3.create(0, axis, -length / 2 - e.tiller),
    { color: "#6b5a3e" },
  );
  builder.affordance({
    id: "traverse",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, e.pin, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    travel: 180,
    reverse: 180,
    parts: ["pin", "yoke-left", "yoke-right"],
  });
  builder.affordance({
    id: "elevation",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, axis, 0),
      AutoMovieEngineVector3.create(-1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    travel: e.tilt,
    reverse: e.tilt,
    parts: ["tube", "tiller"],
    rides: "traverse",
  });
  builder.affordance({
    id: "muzzle",
    kind: "socket",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, axis, length / 2),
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
        -length / 2 + length * CANNON_PIECES_ESTIMATES.vent,
      ),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    rides: "elevation",
  });
  builder.affordance({
    id: "tiller",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, axis, -length / 2 - e.tiller / 2),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "power",
    aperture: (2 * outer) / 3,
    length: e.tiller,
    rides: "elevation",
  });
}
