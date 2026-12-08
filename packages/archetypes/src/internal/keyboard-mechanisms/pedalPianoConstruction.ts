import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { PIANO_PEDAL_DIMENSIONS } from "./PIANO_PEDAL_DIMENSIONS";
import type { PianoPedalBuilder } from "./PianoPedalBuilder";

/**
 * Fit a moving right-hand damper pedal to the base of the upright case. See
 * https://data.yamaha.com/files/download/other_assets/4/331094/shta_om_en_YG744A0.pdf
 * and
 * https://usa.yamaha.com/products/musical_instruments/pianos/upright_pianos/u_series/u-series.html.
 *
 * @param builder The instrument builder.
 * @param front The case's front plane along local +Z, metres.
 */
export function pedalPianoConstruction(builder: PianoPedalBuilder, front: number): void {
  const centre: number = front + PIANO_PEDAL_DIMENSIONS.projection;
  const y: number = PIANO_PEDAL_DIMENSIONS.restHeight - PIANO_PEDAL_DIMENSIONS.thickness / 2;
  const color: string = "#ad8a46";
  builder.box(
    "damper-pedal-neck",
    AutoMovieEngineVector3.create(
      PIANO_PEDAL_DIMENSIONS.width / 2,
      PIANO_PEDAL_DIMENSIONS.thickness,
      PIANO_PEDAL_DIMENSIONS.projection + PIANO_PEDAL_DIMENSIONS.thickness,
    ),
    AutoMovieEngineVector3.create(
      PIANO_PEDAL_DIMENSIONS.right,
      y,
      (front + centre - PIANO_PEDAL_DIMENSIONS.thickness) / 2,
    ),
    { color },
  );
  builder.box(
    "damper-pedal-plate",
    AutoMovieEngineVector3.create(
      PIANO_PEDAL_DIMENSIONS.width,
      PIANO_PEDAL_DIMENSIONS.thickness,
      PIANO_PEDAL_DIMENSIONS.depth,
    ),
    AutoMovieEngineVector3.create(PIANO_PEDAL_DIMENSIONS.right, y, centre),
    { color },
  );
  builder.affordance({
    id: "damperPedalHinge",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        PIANO_PEDAL_DIMENSIONS.right,
        PIANO_PEDAL_DIMENSIONS.restHeight,
        front,
      ),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    travel: (Math.asin(PIANO_PEDAL_DIMENSIONS.drop / PIANO_PEDAL_DIMENSIONS.projection) * 180) / Math.PI,
    parts: ["damper-pedal-neck", "damper-pedal-plate"],
  });
  builder.affordance({
    id: "damperPedal",
    kind: "pedal",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(
        PIANO_PEDAL_DIMENSIONS.right,
        PIANO_PEDAL_DIMENSIONS.restHeight,
        centre,
      ),
    ),
    extent: null,
    width: PIANO_PEDAL_DIMENSIONS.width,
    depth: PIANO_PEDAL_DIMENSIONS.depth,
    rides: "damperPedalHinge",
  });
}
