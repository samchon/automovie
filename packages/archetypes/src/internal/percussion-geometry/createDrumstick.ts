import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";

/**
 * A scenic wooden drumstick along +Y, with its butt at the origin. The overall
 * length and shaft diameter follow the Vic Firth American Classic 5A
 * (https://vicfirth.com/products/american-classicr-5a-doubleglaze-double-coat-of-lacquer-finish).
 * The shoulder, spherical bead, grip placement and 50 g mass are scenic
 * estimates. `face` is the bead's tangent point on +Z. The grip frame is offset
 * by the same amount, so the line to the face follows the stick and the shaft
 * clears the head when the bead lands.
 * Parameter params: The scene id.
 * Returns: A rigid wooden stick with `grip` and `face` contacts.
 */
export function createDrumstick(
  params: AutoMovieArchetypeInstrument.ICreateDrumstickParams = {},
): AutoMovieArchetype<"grip" | "face", never> {
  const length: number = 0.4064;
  const shaftRadius: number = 0.014351 / 2;
  const beadRadius: number = 0.009;
  const bead: number = length - beadRadius;
  const shoulder: number = 0.8 * length;
  const color: string = "#c58b54";
  const builder: AutoMovieArchetypeBuilder<"grip" | "face", never> =
    new AutoMovieArchetypeBuilder({
      id: params.id,
      name: "drumstick",
      material: "wood",
      draw: new AutoMovieArchetypeDrawSession<never>(
        "drumstick",
        {},
        undefined,
      ),
    });
  builder.rod(
    "shaft",
    shaftRadius,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, shoulder, 0),
    { color },
  );
  builder.rod(
    "neck",
    shaftRadius * 0.55,
    AutoMovieEngineVector3.create(0, shoulder, 0),
    AutoMovieEngineVector3.create(0, bead, 0),
    {
      color,
    },
  );
  builder.ball("bead", beadRadius, AutoMovieEngineVector3.create(0, bead, 0), {
    color,
  });
  builder.affordance({
    id: "grip",
    kind: "handle",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, 0.105, beadRadius),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "power",
    aperture: 2 * shaftRadius,
  });
  builder.affordance({
    id: "face",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, bead, beadRadius),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
  });
  return builder.build(0.05);
}
