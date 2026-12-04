import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeStartingBlock } from "../../../sport/AutoMovieArchetypeStartingBlock";

/**
 * A sprinter's starting block: a rail along the lane with a front and a rear
 * foot plate.
 */
export function createStartingBlockArchetype(
  params: AutoMovieArchetypeStartingBlock.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStartingBlock.Affordance,
  AutoMovieArchetypeStartingBlock.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeStartingBlock.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeStartingBlock.Dimension>(
      "startingBlock",
      AutoMovieArchetypeStartingBlock.UNITS,
      seed,
      params,
    );
  const model: ICreateModel =
    draw.model<AutoMovieArchetypeStartingBlock.Model>(
      "model",
      params.model,
      AutoMovieArchetypeStartingBlock.MODELS,
    );
  const d: Record<AutoMovieArchetypeStartingBlock.Dimension, number> = {
    ...draw.dimensions(AutoMovieArchetypeStartingBlock.BANDS),
    rail: model.figures.rail!,
    plateWidth: model.figures.plateWidth!,
    plateHeight: model.figures.plateHeight!,
    mass: model.figures.mass!,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeStartingBlock.Affordance,
    AutoMovieArchetypeStartingBlock.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: `starting block ${model.name}`,
    draw,
  });
  const rail: number = d.rail;
  const plate: Readonly<ICreatePlate> = {
    width: d.plateWidth,
    height: d.plateHeight,
    thick: AutoMovieArchetypeStartingBlock.PLATE_THICKNESS,
  };
  const length: number = d.setback + d.spacing + plate.height;
  builder.box(
    "rail",
    AutoMovieEngineVector3.create(rail, rail / 2, length),
    AutoMovieEngineVector3.create(0, rail / 4, -length / 2),
    {
      color: "#8a8d91",
    },
  );
  const tilt: number = d.angle * AutoMovieArchetypeUnits.DEGREE;
  // Turned about -X, the plate's top leans back toward -Z and its face
  // (+Z) looks forward and up.
  const rotation: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(
      AutoMovieEngineVector3.create(1, 0, 0),
)(
      -d.angle,
    );
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    Math.sin(tilt),
    Math.cos(tilt),
  );
  for (const [id, back, side] of [
    ["front", d.setback, -1],
    ["rear", d.setback + d.spacing, 1],
  ] as const) {
    // The plate's centre: its lowest (back) edge on the rail's top, its
    // face's bottom edge `back` behind the rail's front end.
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      (side * (rail + plate.width)) / 2,
      rail / 2 +
        (plate.height / 2) * Math.cos(tilt) +
        (plate.thick / 2) * Math.sin(tilt),
      -back -
        (plate.height / 2) * Math.sin(tilt) -
        (plate.thick / 2) * Math.cos(tilt),
    );
    builder.box(
      `${id}Plate`,
      AutoMovieEngineVector3.create(plate.width, plate.height, plate.thick),
      centre,
      {
        color: "#2c2f33",
        rotation,
      },
    );
    builder.affordance({
      id,
      kind: "pedal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.add(
          centre,
          AutoMovieEngineVector3.scale(normal, plate.thick / 2),
        ),
        normal,
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      width: plate.width,
      depth: plate.height,
    });
  }
  return builder.build(d.mass);
}

interface ICreateModel {
  name: AutoMovieArchetypeStartingBlock.Model | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeStartingBlock.Dimension, number>>
  >;
}

interface ICreatePlate {
  width: number;
  height: number;
  thick: number;
}
