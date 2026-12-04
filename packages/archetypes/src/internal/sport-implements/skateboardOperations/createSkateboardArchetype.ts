import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeSkateboard } from "../../../sport/AutoMovieArchetypeSkateboard";

/** A skateboard standing on its wheels, its nose toward `-Z`. */
export function createSkateboardArchetype(
  params: AutoMovieArchetypeSkateboard.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeSkateboard.Affordance,
  AutoMovieArchetypeSkateboard.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSkateboard.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeSkateboard.Dimension>(
      "skateboard",
      AutoMovieArchetypeSkateboard.UNITS,
      seed,
      params,
    );
  const model: ICreateModel = draw.model<AutoMovieArchetypeSkateboard.Model>(
    "model",
    params.model,
    AutoMovieArchetypeSkateboard.MODELS,
  );
  const d: Record<AutoMovieArchetypeSkateboard.Dimension, number> = {
    ...draw.dimensions(AutoMovieArchetypeSkateboard.BANDS),
    width: model.figures.width!,
    length: model.figures.length!,
    wheelbase: model.figures.wheelbase!,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeSkateboard.Affordance,
    AutoMovieArchetypeSkateboard.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "wood",
    id: params.id,
    name: `skateboard ${model.name}`,
    draw,
  });
  const width: number = d.width;
  const length: number = d.length;
  const base: number = d.wheelbase / 2;
  const radius: number = d.wheel / 2;
  const under: number = radius + d.truck;
  const top: number = under + d.thickness;
  builder.box(
    "deck",
    AutoMovieEngineVector3.create(width, d.thickness, length),
    AutoMovieEngineVector3.create(0, under + d.thickness / 2, 0),
    {
      color: "#c8a77a",
    },
  );
  for (const [end, sign] of [
    ["front", -1],
    ["back", 1],
  ] as const) {
    const z: number = sign * base;
    builder.box(
      `truck-${end}`,
      AutoMovieEngineVector3.create(
        width - 2 * ESTIMATES.wheel,
        d.truck,
        ESTIMATES.baseplate,
      ),
      AutoMovieEngineVector3.create(0, radius + d.truck / 2, z),
      { color: "#9aa1a8" },
    );
    for (const [side, x] of [
      ["left", 1],
      ["right", -1],
    ] as const) {
      builder.rod(
        `wheel-${end}-${side}`,
        radius,
        AutoMovieEngineVector3.create(
          x * (width / 2 - ESTIMATES.wheel),
          radius,
          z,
        ),
        AutoMovieEngineVector3.create(x * (width / 2), radius, z),
        { color: "#f2efe6" },
      );
      builder.affordance({
        id: `wheel-${end}-${side}`,
        kind: "ledge",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(
            x * (width / 2 - ESTIMATES.wheel / 2),
            0,
            z,
          ),
        ),
        extent: null,
        length: ESTIMATES.wheel,
      });
    }
    builder.affordance({
      id: end === "front" ? "frontStance" : "rearStance",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, top, z),
      ),
      extent: null,
      width,
      depth: ESTIMATES.baseplate,
    });
  }
  builder.affordance({
    id: "deck",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, top, 0),
    ),
    extent: null,
    width,
    depth: length,
  });
  for (const [id, sign] of [
    ["nose", -1],
    ["tail", 1],
  ] as const)
    builder.affordance({
      id,
      kind: "ledge",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, top, (sign * length) / 2),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(sign, 0, 0),
      ),
      extent: null,
      length: width,
    });
  builder.affordance({
    id: "tailStrike",
    kind: "ledge",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, under, length / 2),
    ),
    extent: null,
    length: width,
  });
  // Leave a half-wheel diameter between the ball of the foot and the rear edge.
  builder.affordance({
    id: "tailStance",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, top, length / 2 - radius),
    ),
    extent: null,
    width,
    depth: 2 * radius,
  });
  return builder.build(d.mass);
}

interface ICreateModel {
  name: AutoMovieArchetypeSkateboard.Model | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeSkateboard.Dimension, number>>
  >;
}

/*
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `wheel`, a wheel's width; `baseplate`, a truck's
 * block along the deck.
 */
const ESTIMATES: Readonly<IEstimates> = {
  wheel: 0.032,
  baseplate: 0.08,
};

interface IEstimates {
  wheel: number;
  baseplate: number;
}
