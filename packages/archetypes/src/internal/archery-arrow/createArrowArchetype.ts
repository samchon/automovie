import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { AutoMovieArchetypeArrow } from "../../archery/AutoMovieArchetypeArrow";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import { STAGE_SHAFT_TOKEN_PINCH } from "../stage-prop-geometry/STAGE_SHAFT_TOKEN_PINCH";
import { projectileFlight } from "../stage-prop-geometry/projectileFlight";
import { ARROW_BANDS } from "./ARROW_BANDS";
import { ARROW_MODELS } from "./ARROW_MODELS";
import { ARROW_UNITS } from "./ARROW_UNITS";
import { canonicalizeArrowFrame } from "./canonicalizeArrowFrame";

/**
 * Construct a wooden archery arrow standing along `+Y` from its nock at the
 * origin to its striking point, with canonicalized rest affordances and
 * cited flight data.
 *
 * @param params Optional historical specimen, dimension overrides and scene id.
 * @param seed Draws free dimensions and specimen choice; midpoints and default
 *   specimen when absent.
 * @returns The admitted arrow archetype or independent input findings.
 */
export function createArrowArchetype(
  params: AutoMovieArchetypeArrow.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeArrow.Affordance,
  AutoMovieArchetypeArrow.Dimension
> {
  const errors: IAutoMovieArchetypeError[] = [];
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeArrow.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeArrow.Dimension>(
      "arrow",
      ARROW_UNITS,
      seed,
      params,
      errors,
    );
  const selected = draw.model<AutoMovieArchetypeArrow.Model>(
    "model",
    params.model,
    ARROW_MODELS,
  );
  const drawn: Partial<Record<AutoMovieArchetypeArrow.Dimension, number>> = {
    ...draw.dimensions(ARROW_BANDS),
    ...selected.figures,
  };
  if (errors.length > 0) return refusedArchetypeConstruction(errors);

  const length: number = drawn.length!;
  const diameter: number = drawn.diameter!;
  const mass: number = drawn.mass!;
  const radius: number = diameter / 2;

  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeArrow.Affordance,
    AutoMovieArchetypeArrow.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "wood",
    acoustic: "wood",
    id: params.id,
    name: "arrow",
    draw,
  });

  builder.rod(
    "shaft",
    radius,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, length, 0),
    {
      color: "#b98d5b",
      surface: "wood",
    },
  );

  builder.affordance({
    id: "nock",
    kind: "socket",
    frame: canonicalizeArrowFrame(
      AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0, 0),
        AutoMovieEngineVector3.create(0, -1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
    ),
    extent: null,
  });

  builder.affordance({
    id: "nockGrip",
    kind: "handle",
    symmetry: "round",
    frame: canonicalizeArrowFrame(
      AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, STAGE_SHAFT_TOKEN_PINCH, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
    ),
    extent: null,
    grip: "precision",
    aperture: diameter,
    length: STAGE_SHAFT_TOKEN_PINCH,
  });

  builder.affordance({
    id: "shaft",
    kind: "handle",
    symmetry: "round",
    frame: canonicalizeArrowFrame(
      AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, length / 2, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
    ),
    extent: null,
    grip: "precision",
    aperture: diameter,
    length,
  });

  builder.affordance({
    id: "point",
    kind: "surface",
    direction: "along",
    frame: canonicalizeArrowFrame(
      AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, length, 0),
      ),
    ),
    extent: null,
  });

  builder.affordance({
    id: "tip",
    kind: "surface",
    direction: "along",
    frame: canonicalizeArrowFrame(
      AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, length, 0),
      ),
    ),
    extent: null,
  });

  return {
    success: true,
    value: builder.build(mass, {
      rests: "wood",
      ...projectileFlight("arrow", selected.name, radius),
    }),
  };
}
