import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeBarrel } from "../../../furniture/AutoMovieArchetypeBarrel";

/** Build an upright empty barrel with its axis along model `+Y`. */
export function createBarrelArchetype(
  params: AutoMovieArchetypeBarrel.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBarrel.Affordance,
  AutoMovieArchetypeBarrel.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeBarrel.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeBarrel.Dimension>(
      "barrel",
      AutoMovieArchetypeBarrel.UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeBarrel.Kind = params.kind;
  const drum: Readonly<
    Partial<Record<AutoMovieArchetypeBarrel.Dimension, number>>
  > = draw.model<AutoMovieArchetypeBarrel.Drum>(
    "model",
    params.model,
    AutoMovieArchetypeBarrel.DRUMS[kind],
  ).figures;
  const d: Partial<Record<AutoMovieArchetypeBarrel.Dimension, number>> = {
    ...draw.dimensions(
      AutoMovieArchetypeBarrel.BANDS[kind],
      AutoMovieArchetypeBarrel.BANDS,
    ),
    ...drum,
  };
  const radius: number = d.diameter! / 2;
  const height: number = d.height!;
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeBarrel.Affordance,
    AutoMovieArchetypeBarrel.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "steel",
    id: params.id,
    name: NAMES[kind],
    draw,
  });
  builder.rod(
    kind,
    radius,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, height, 0),
    { color: kind === "keg" ? "#b9bec4" : "#4a6b8a", surface: "steel" },
  );
  for (const [id, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const)
    builder.affordance({
      id,
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(sign * radius, height, 0),
        AutoMovieEngineVector3.create(sign, 0, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "two-hand",
    });
  const outline: IAutoMovieVector3[] = [];
  for (let k: number = 0; k < SIDES; k++) {
    const angle: number = (2 * Math.PI * k) / SIDES;
    outline.push(
      AutoMovieEngineVector3.create(
        radius * Math.cos(angle),
        0,
        radius * Math.sin(angle),
      ),
    );
  }
  builder.affordance({
    id: "top",
    kind: "stack-top",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, height, 0),
    ),
    extent: outline,
  });
  return builder.build(d.mass!, { rests: "steel" });
}

/*
 * How many sides the top's outline has.
 */
const SIDES: number = 16;

/*
 * The readable name of each kind.
 */
const NAMES: Readonly<Record<AutoMovieArchetypeBarrel.Kind, string>> = {
  steelDrum: "steel drum",
  keg: "keg",
};
