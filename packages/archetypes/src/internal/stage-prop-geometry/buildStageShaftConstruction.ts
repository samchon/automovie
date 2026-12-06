import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeStageWeaponProp } from "../../props/AutoMovieArchetypeStageWeaponProp";

import { STAGE_SHAFT_DISPLAY_HEIGHTS } from "./STAGE_SHAFT_DISPLAY_HEIGHTS";
import { STAGE_SHAFT_HEIGHT } from "./STAGE_SHAFT_HEIGHT";
import { STAGE_SHAFT_UNITS } from "./STAGE_SHAFT_UNITS";
import type { StageShaftConstructionDecorate } from "./StageShaftConstructionDecorate";

/**
 * Build a padded stage form around its hand-held base.
 *
 * A display height sets the base shape, while the supplied decoration records
 * the visible silhouette and its additional marks.
 * Parameter kind: Catalogue silhouette label.
 * Parameter shaftRatio: Fraction of display height occupied by the shaft.
 * Parameter decorate: Adds the selected silhouette's parts and contacts.
 * Parameter params: An optional scene id and height in metres.
 * Parameter seed: Uses the original named draw session to resolve omitted settings.
 * Returns: The digital model and its authored contact frames.
 * For inputs the selected catalogue profile
 * cannot use.
 */
export function buildStageShaftConstruction(
  kind: AutoMovieArchetypeStageWeaponProp.Kind,
  params: Omit<AutoMovieArchetypeStageWeaponProp.IParams, "kind">,
  seed: number | undefined,
  shaftRatio: number,
  decorate: StageShaftConstructionDecorate,
): AutoMovieArchetype<
  AutoMovieArchetypeStageWeaponProp.Affordance,
  AutoMovieArchetypeStageWeaponProp.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeStageWeaponProp.Dimension> =
    new AutoMovieArchetypeDrawSession("stageWeaponProp", STAGE_SHAFT_UNITS, seed, {
      height: params.height,
    });
  // The chosen silhouette fixes its display height unless the scene supplies one.
  const height: number =
    params.height === undefined
      ? draw.derive("height", STAGE_SHAFT_DISPLAY_HEIGHTS[kind])
      : draw.dimensions({ height: STAGE_SHAFT_HEIGHT }).height;
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeStageWeaponProp.Affordance,
    AutoMovieArchetypeStageWeaponProp.Dimension
  > = new AutoMovieArchetypeBuilder({
    draw,
    id: params.id,
    name: `padded ${kind} stage prop`,
    material: "foam",
  });
  const shaftRadius: number = Math.min(0.02, 0.03 * height);
  const shaftTop: number = shaftRatio * height;
  builder.rod(
    "shaft",
    shaftRadius,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, shaftTop, 0),
    {
      color: "#55516d",
    },
  );

  decorate(builder, height, shaftTop, shaftRadius);

  const gripLength: number = Math.min(0.14, 0.22 * height);
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, shaftTop / 2, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "power",
    aperture: 2 * shaftRadius,
    length: gripLength,
  });
  return builder.build(0.2);
}
