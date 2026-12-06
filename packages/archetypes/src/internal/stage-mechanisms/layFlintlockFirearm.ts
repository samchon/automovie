import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { IFirearmLayFlintlockIds } from "./IFirearmLayFlintlockIds";
import { FIREARM_FLINTLOCK } from "./FIREARM_FLINTLOCK";
import type { IArchetypeBuilderTypesOptions } from "../model-assembly/IArchetypeBuilderTypesOptions";

/**
 * Lay a flintlock on a gun under construction.
 *
 * @param builder The gun under construction.
 * @param hole The touch hole on the barrel's line, at the breech.
 * @param ids The gun's ids for the cock, its spur, the frizzen and the pan.
 */
export function layFlintlockFirearm<
  Affordance extends string,
  Dimension extends string,
>(
  builder: AutoMovieArchetypeBuilder<Affordance, Dimension>,
  hole: IAutoMovieVector3,
  ids: Readonly<IFirearmLayFlintlockIds<Affordance>>,
): void {
  const steel: IArchetypeBuilderTypesOptions = { color: "#2c2f33" };
  const x: number = hole.x - FIREARM_FLINTLOCK.side;
  const pan: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    x,
    hole.y + FIREARM_FLINTLOCK.rise,
    hole.z + FIREARM_FLINTLOCK.pan,
  );
  const frizzen: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    x,
    hole.y + FIREARM_FLINTLOCK.rise,
    hole.z + FIREARM_FLINTLOCK.frizzen,
  );
  const cock: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    x,
    hole.y,
    hole.z - FIREARM_FLINTLOCK.cock,
  );
  builder.box(
    "lock-plate",
    AutoMovieEngineVector3.create(
      FIREARM_FLINTLOCK.plate,
      FIREARM_FLINTLOCK.height,
      FIREARM_FLINTLOCK.cock + FIREARM_FLINTLOCK.frizzen,
    ),
    AutoMovieEngineVector3.create(
      x - FIREARM_FLINTLOCK.plate,
      hole.y,
      hole.z + (FIREARM_FLINTLOCK.frizzen - FIREARM_FLINTLOCK.cock) / 2,
    ),
    steel,
  );
  builder.box(
    "pan",
    AutoMovieEngineVector3.create(
      FIREARM_FLINTLOCK.pan,
      FIREARM_FLINTLOCK.depth,
      FIREARM_FLINTLOCK.pan,
    ),
    pan,
    steel,
  );
  builder.box(
    "frizzen",
    AutoMovieEngineVector3.create(
      FIREARM_FLINTLOCK.pan,
      FIREARM_FLINTLOCK.height,
      FIREARM_FLINTLOCK.steel,
    ),
    AutoMovieEngineVector3.add(
      frizzen,
      AutoMovieEngineVector3.create(0, FIREARM_FLINTLOCK.height / 2, 0),
    ),
    steel,
  );
  // The cock at rest lies forward and up from its pivot, its jaw down on the frizzen's face; the thumb piece tops the jaw.
  const jaw: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    frizzen,
    AutoMovieEngineVector3.create(0, FIREARM_FLINTLOCK.height, 0),
  );
  builder.rod("cock", FIREARM_FLINTLOCK.jaw, cock, jaw, steel);
  builder.ball("spur", FIREARM_FLINTLOCK.jaw, jaw, steel);
  builder.affordance({
    id: ids.pan,
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      pan,
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
  });
  builder.affordance({
    id: ids.frizzen,
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      frizzen,
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    travel: FIREARM_FLINTLOCK.open,
    parts: ["frizzen"],
  });
  builder.affordance({
    id: ids.cock,
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      cock,
      AutoMovieEngineVector3.create(-1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    travel: FIREARM_FLINTLOCK.full,
    parts: ["cock", "spur"],
  });
  // The thumb takes the spur from behind the cock's end, drawing it back about the pivot.
  builder.affordance({
    id: ids.spur,
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      jaw,
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(jaw, cock),
      ),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "precision",
    aperture: 2 * FIREARM_FLINTLOCK.jaw,
    length: 2 * FIREARM_FLINTLOCK.jaw,
    rides: ids.cock,
  });
}
