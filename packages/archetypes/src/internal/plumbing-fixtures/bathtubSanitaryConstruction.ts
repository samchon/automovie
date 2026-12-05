import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { SanitaryConstructionBuilder } from "./SanitaryConstructionBuilder";
import type { SanitaryConstructionDrawn } from "./SanitaryConstructionDrawn";
import { SANITARY_CONSTRUCTION_CHINA } from "./SANITARY_CONSTRUCTION_CHINA";

/**
 * A recessed bath: a floor slab at the well's floor and four walls up to the
 * rim around the well, the well centred in the plan; its length runs along
 * `X`.
 *
 * The well's floor stands the sheet's water depth below the rim: the depth to
 * the overflow, so the true floor lies a little lower.
 * Parameter builder: The builder to fill.
 * Parameter d: The drawn dimensions.
 */
export function bathtubSanitaryConstruction(builder: SanitaryConstructionBuilder, d: SanitaryConstructionDrawn): void {
  const rim: number = d.rim!;
  const length: number = d.length!;
  const width: number = d.width!;
  const floor: number = rim - d.waterDepth!;
  const wellX: number = d.wellLength!;
  const wellZ: number = d.wellWidth!;
  const end: number = (length - wellX) / 2;
  const side: number = (width - wellZ) / 2;
  builder.box(
    "floor",
    AutoMovieEngineVector3.create(length, floor, width),
    AutoMovieEngineVector3.create(0, floor / 2, width / 2),
    {
      color: SANITARY_CONSTRUCTION_CHINA,
    },
  );
  for (const [id, z] of [
    ["back", side / 2],
    ["apron", width - side / 2],
  ] as const)
    builder.box(
      id,
      AutoMovieEngineVector3.create(length, rim - floor, side),
      AutoMovieEngineVector3.create(0, (rim + floor) / 2, z),
      { color: SANITARY_CONSTRUCTION_CHINA },
    );
  for (const [id, sign] of [
    ["end-left", 1],
    ["end-right", -1],
  ] as const)
    builder.box(
      id,
      AutoMovieEngineVector3.create(end, rim - floor, wellZ),
      AutoMovieEngineVector3.create(
        (sign * (length - end)) / 2,
        (rim + floor) / 2,
        width / 2,
      ),
      { color: SANITARY_CONSTRUCTION_CHINA },
    );
  builder.affordance({
    id: "rim",
    kind: "ledge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, rim, width),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    length,
  });

  // Stepping in over the front wall: its top face and the top's outer
  // edge, which a step over clears going across (`HumanObstacle`).
  builder.affordance({
    id: "edge",
    kind: "ledge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, rim, width),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    length,
  });
  builder.affordance({
    id: "top",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, rim, width - side / 2),
    ),
    extent: null,
    width: length,
    depth: side,
  });
  builder.affordance({
    id: "bottom",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, floor, width / 2),
    ),
    extent: null,
    width: wellX,
    depth: wellZ,
  });

  // A bather sits on the well's floor with the back to the -X end wall,
  // facing along the well: the seat's front edge half the well from that
  // wall, as wide as the well, its back the wall up to the rim.
  builder.affordance({
    id: "seat",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, floor, width / 2),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    depth: wellX / 2,
    width: wellZ,
    back: rim - floor,
  });
  builder.affordance({
    id: "backrest",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(-wellX / 2, (rim + floor) / 2, width / 2),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    width: wellZ,
    depth: rim - floor,
  });
}
