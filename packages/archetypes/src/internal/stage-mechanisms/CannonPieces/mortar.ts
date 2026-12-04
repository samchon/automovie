import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";

import type { Builder } from "./Builder";
import type { Drawn } from "./Drawn";
import { ESTIMATES } from "./ESTIMATES";
import { MORTAR_ELEVATION } from "./MORTAR_ELEVATION";

/**
 * Lay a mortar on its bed, its tube fixed at 45 degrees.
 * Parameter builder: The cannon under construction.
 * Parameter d: The cannon's dimensions.
 */
export function mortar(builder: Builder, d: Drawn): void {
  const width: number = d.bedWidth!;
  const height: number = width * ESTIMATES.bed;
  const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    height + width * ESTIMATES.mortar,
    0,
  );
  const length: number = d.length!;
  const outer: number = (d.bore! / 2) * ESTIMATES.tube;
  const angle: number = MORTAR_ELEVATION * AutoMovieArchetypeUnits.DEGREE;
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
        AutoMovieEngineVector3.scale(along, length * ESTIMATES.vent),
      ),
      AutoMovieEngineVector3.create(0, Math.cos(angle), -Math.sin(angle)),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
}
