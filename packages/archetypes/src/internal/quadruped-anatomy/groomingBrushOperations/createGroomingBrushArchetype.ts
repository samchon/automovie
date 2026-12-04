import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeGroomingBrush } from "../../../animals/AutoMovieArchetypeGroomingBrush";

/**
 * A horse's body brush: a flat wooden back held in the palm and a block of
 * bristles under it.
 */
export function createGroomingBrushArchetype(
  params: AutoMovieArchetypeGroomingBrush.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeGroomingBrush.Affordance,
  AutoMovieArchetypeGroomingBrush.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeGroomingBrush.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeGroomingBrush.Dimension>(
      "groomingBrush",
      AutoMovieArchetypeGroomingBrush.UNITS,
      seed,
      params,
    );
  const d: Partial<
    Record<AutoMovieArchetypeGroomingBrush.Dimension, number>
  > = draw.dimensions(AutoMovieArchetypeGroomingBrush.BANDS);
  const length: number = d.length!;
  const width: number = d.width!;
  const bristle: number = d.bristle!;
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeGroomingBrush.Affordance,
    AutoMovieArchetypeGroomingBrush.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "wood",
    id: params.id,
    name: "body brush",
    draw,
  });
  builder.box(
    "bristles",
    AutoMovieEngineVector3.create(width, bristle, length),
    AutoMovieEngineVector3.create(0, bristle / 2, 0),
    { color: "#c9b48a" },
  );
  builder.box(
    "back",
    AutoMovieEngineVector3.create(width, BACK, length),
    AutoMovieEngineVector3.create(0, bristle + BACK / 2, 0),
    { color: "#7a4a2a" },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, bristle + BACK, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "power",
    aperture: BACK,
  });
  builder.affordance({
    id: "face",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
  });
  return builder.build(MASS);
}

/*
 * The brush's back thickness, metres: authored, neither listing gives it.
 */
const BACK: number = 0.02;

/*
 * The brush's mass, kilograms: authored, neither listing gives it.
 */
const MASS: number = 0.2;
