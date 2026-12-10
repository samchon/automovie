import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCloth } from "../../props/AutoMovieArchetypeCloth";
import { UP } from "../world-axes/UP";
import { CLOTH_BANDS } from "./CLOTH_BANDS";
import { CLOTH_UNITS } from "./CLOTH_UNITS";

/**
 * Build a towel or a sheet flat on the floor with its four corner grips, or a
 * flag on its staff with the staff's grip, and publish the rest panel.
 *
 * @param params The model and any fixed dimension.
 * @param seed The seed that draws every dimension left free inside its band;
 *   absent, each takes the middle of its band.
 * @returns The cloth.
 * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band,
 *   or a staff dimension fixed on a towel or a sheet.
 */
export function createCloth(
  params: AutoMovieArchetypeCloth.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCloth.Affordance,
  AutoMovieArchetypeCloth.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeCloth.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCloth.Dimension>(
      "cloth",
      CLOTH_UNITS,
      seed,
      params,
    );
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCloth.Affordance,
    AutoMovieArchetypeCloth.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "fabric",
    id: params.id ?? params.model,
    name: params.model,
    draw,
  });

  if (params.model === "flag") {
    const d: Record<AutoMovieArchetypeCloth.Dimension, number> =
      draw.dimensions(CLOTH_BANDS.flag, CLOTH_BANDS);
    const radius: number = d.staffDiameter / 2;
    builder.rod(
      "staff",
      radius,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, d.staffLength, 0),
      { color: STAFF },
    );
    // The hoist runs down the staff's side from its top, and the fly out along +X; the panel's +X is up the hoist, so its +Z is out along the fly.
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      radius + d.length / 2,
      d.staffLength - d.width / 2,
      0,
    );
    builder.box(
      "panel",
      AutoMovieEngineVector3.create(d.length, d.width, d.thickness),
      centre,
      { color: FLAG },
    );
    const clear: number = d.staffLength - d.width;
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, clear / 2, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
        UP,
      ),
      extent: null,
      grip: "power",
      aperture: d.staffDiameter,
      length: clear,
    });
    builder.publish({
      kind: "cloth",
      model: "flag",
      panel: AutoMovieArchetypeFrame.facing(
        centre,
        AutoMovieEngineVector3.create(0, 0, 1),
        UP,
      ),
      width: d.width,
      length: d.length,
      thickness: d.thickness,
      arealMass: d.arealMass,
      hoist: {
        from: AutoMovieEngineVector3.create(radius, d.staffLength, 0),
        to: AutoMovieEngineVector3.create(radius, clear, 0),
      },
    });
    return builder.build(
      d.arealMass * d.width * d.length +
        STAFF_DENSITY * Math.PI * radius * radius * d.staffLength,
    );
  }

  const d: Record<
    "width" | "length" | "thickness" | "arealMass",
    number
  > = draw.dimensions(CLOTH_BANDS[params.model], CLOTH_BANDS);
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    d.thickness / 2,
    0,
  );
  builder.box(
    "panel",
    AutoMovieEngineVector3.create(d.width, d.thickness, d.length),
    centre,
    { color: params.model === "towel" ? TOWEL : SHEET },
  );
  // Each corner on the top face, pinched across the cloth's thickness from above.
  for (const [id, x, z] of CORNERS)
    builder.affordance({
      id,
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          (x * d.width) / 2,
          d.thickness,
          (z * d.length) / 2,
        ),
        UP,
        AutoMovieEngineVector3.create(x, 0, 0),
      ),
      extent: null,
      grip: "precision",
      aperture: d.thickness,
    });
  const panel: IAutoMovieTransform = AutoMovieArchetypeFrame.facing(
    centre,
    UP,
    AutoMovieEngineVector3.create(1, 0, 0),
  );
  builder.publish({
    kind: "cloth",
    model: params.model,
    panel,
    width: d.width,
    length: d.length,
    thickness: d.thickness,
    arealMass: d.arealMass,
    hoist: null,
  });
  return builder.build(d.arealMass * d.width * d.length);
}

/** A loose cloth's corners: id, the side along `+X` and the end along `+Z`. */
const CORNERS: readonly (readonly [
  AutoMovieArchetypeCloth.Affordance,
  number,
  number,
])[] = [
  ["frontLeftCorner", 1, 1],
  ["frontRightCorner", -1, 1],
  ["backLeftCorner", 1, -1],
  ["backRightCorner", -1, -1],
];

/**
 * A flag staff's density, kilograms per cubic metre: an estimate for a
 * softwood dowel, 450 to 700 dry; provisional, no measurement was read.
 */
const STAFF_DENSITY: number = 600;

/** Colours: a cream towel, a white sheet, a red flag and a wooden staff. */
const TOWEL: string = "#d9ccb4";

/** See `TOWEL`. */
const SHEET: string = "#e9edf2";

/** See `TOWEL`. */
const FLAG: string = "#b8322a";

/** See `TOWEL`. */
const STAFF: string = "#8a6a45";
