import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";

/**
 * Fit a moving right-hand damper pedal to the base of the upright case. See
 * https://data.yamaha.com/files/download/other_assets/4/331094/shta_om_en_YG744A0.pdf
 * and
 * https://usa.yamaha.com/products/musical_instruments/pianos/upright_pianos/u_series/u-series.html.
 * Parameter builder: The instrument builder.
 * Parameter front: The case's front plane along local +Z, metres.
 */
export function PianoPedalConstruction(builder: Builder, front: number): void {
  const centre: number = front + D.projection;
  const y: number = D.restHeight - D.thickness / 2;
  const color: string = "#ad8a46";
  builder.box(
    "damper-pedal-neck",
    AutoMovieEngineVector3.create(
      D.width / 2,
      D.thickness,
      D.projection + D.thickness,
    ),
    AutoMovieEngineVector3.create(
      D.right,
      y,
      (front + centre - D.thickness) / 2,
    ),
    { color },
  );
  builder.box(
    "damper-pedal-plate",
    AutoMovieEngineVector3.create(D.width, D.thickness, D.depth),
    AutoMovieEngineVector3.create(D.right, y, centre),
    { color },
  );
  builder.affordance({
    id: "damperPedalHinge",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(D.right, D.restHeight, front),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    travel: (Math.asin(D.drop / D.projection) * 180) / Math.PI,
    parts: ["damper-pedal-neck", "damper-pedal-plate"],
  });
  builder.affordance({
    id: "damperPedal",
    kind: "pedal",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(D.right, D.restHeight, centre),
    ),
    extent: null,
    width: D.width,
    depth: D.depth,
    rides: "damperPedalHinge",
  });
}

/**
 * The upright piano builder that owns the cabinet and its pedal.
 */
type Builder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeInstrument.Affordance,
  AutoMovieArchetypeInstrument.Dimension
>;

/**
 * Upright damper pedal dimensions in metres. The Yamaha U Series gallery and
 * TransAcoustic owner's manual show the right pedal protruding from the lower
 * front of the case. These dimensions approximate that profile and the visible
 * stroke for a coarse animation asset.
 */
const D = {
  right: 0.09,
  restHeight: 0.067,
  projection: 0.095,
  width: 0.047,
  depth: 0.115,
  thickness: 0.012,
  drop: 0.012,
} as const;
