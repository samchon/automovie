import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { SANITARY_CONSTRUCTION_CHINA } from "./SANITARY_CONSTRUCTION_CHINA";
import { SANITARY_CONSTRUCTION_CHROME } from "./SANITARY_CONSTRUCTION_CHROME";
import { SANITARY_CONSTRUCTION_ESTIMATES } from "./SANITARY_CONSTRUCTION_ESTIMATES";
import { SANITARY_CONSTRUCTION_VALVE } from "./SANITARY_CONSTRUCTION_VALVE";
import type { SanitaryConstructionBuilder } from "./SanitaryConstructionBuilder";
import type { SanitaryConstructionDrawn } from "./SanitaryConstructionDrawn";

/**
 * A one-piece transfer shower: a tray the threshold's height under the inside
 * and the walls, a back wall and two side walls, the folding seat on the `+X`
 * wall from the back wall to the 75 mm (3 in) short of the entry ADA 610.3
 * allows, and the valve on the `-X` wall across from the seat's middle.
 *
 * The valve is a `knob` the hand turns from closed toward hot by the
 * pressure-balance cartridge's `VALVE` degrees.
 *
 * @param builder The builder to fill.
 * @param d The drawn dimensions.
 */
export function showerSanitaryConstruction(builder: SanitaryConstructionBuilder, d: SanitaryConstructionDrawn): void {
  const inside: number = d.interior!;
  const wall: number = SANITARY_CONSTRUCTION_ESTIMATES.wall;
  const height: number = d.wallHeight!;
  const step: number = d.threshold!;
  const outer: number = inside + 2 * wall;
  const depth: number = inside + wall;
  const half: number = inside / 2;
  builder.box(
    "tray",
    AutoMovieEngineVector3.create(outer, step, depth),
    AutoMovieEngineVector3.create(0, step / 2, depth / 2),
    {
      color: SANITARY_CONSTRUCTION_CHINA,
    },
  );
  builder.box(
    "wall-back",
    AutoMovieEngineVector3.create(outer, height - step, wall),
    AutoMovieEngineVector3.create(0, (height + step) / 2, wall / 2),
    { color: SANITARY_CONSTRUCTION_CHINA },
  );
  for (const [id, sign] of [
    ["wall-left", 1],
    ["wall-right", -1],
  ] as const)
    builder.box(
      id,
      AutoMovieEngineVector3.create(wall, height - step, inside),
      AutoMovieEngineVector3.create(
        sign * (half + wall / 2),
        (height + step) / 2,
        wall + half,
      ),
      { color: SANITARY_CONSTRUCTION_CHINA },
    );

  // The seat runs from the back wall to 75 mm short of the entry and stands out its drawn depth from the +X wall.
  const run: number = inside - 0.075;
  const seat: number = d.seat!;
  const out: number = half - d.seatDepth!;
  builder.box(
    "seat",
    AutoMovieEngineVector3.create(
      d.seatDepth!,
      SANITARY_CONSTRUCTION_ESTIMATES.seatThickness,
      run,
    ),
    AutoMovieEngineVector3.create(
      (half + out) / 2,
      seat - SANITARY_CONSTRUCTION_ESTIMATES.seatThickness / 2,
      wall + run / 2,
    ),
    { color: "#d8d4cc" },
  );
  builder.rod(
    "valve",
    0.03,
    AutoMovieEngineVector3.create(-half, d.control!, wall + run / 2),
    AutoMovieEngineVector3.create(-half + 0.03, d.control!, wall + run / 2),
    { color: SANITARY_CONSTRUCTION_CHROME },
  );
  builder.affordance({
    id: "tray",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, step, wall + half),
    ),
    extent: null,
    width: inside,
    depth: inside,
  });
  builder.affordance({
    id: "threshold",
    kind: "ledge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, step, depth),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    length: inside,
  });
  builder.affordance({
    id: "entry",
    kind: "aperture",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, step, depth),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(-1, 0, 0),
    ),
    extent: null,
    width: inside,
    height: height - step,
  });
  builder.affordance({
    id: "seat",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(out, seat, wall + run / 2),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    width: run,
    depth: d.seatDepth!,
  });
  builder.affordance({
    id: "control",
    kind: "knob",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(-half, d.control!, wall + run / 2),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "power",
    travel: SANITARY_CONSTRUCTION_VALVE,
  });
}
