import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDimensions,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_BANDS } from "./CAR_BANDS";
import { CAR_MODELS } from "./CAR_MODELS";
import { CAR_RECIPE_UNITS } from "./CAR_RECIPE_UNITS";
import type { ICarGroup } from "./ICarGroup";
import { declareCarControls, declareCarSeats } from "./declareCarCabin";
import { declareCarDoors } from "./declareCarDoors";
import { declareCarRear } from "./declareCarRear";
import { declareCarShell } from "./declareCarShell";
import { declareCarWheels } from "./declareCarWheels";
import { layoutCar } from "./layoutCar";

/** The axes a car is chosen on. */
interface IChoices {
  kind: AutoMovieArchetypeCar.Kind;
  drive: "left" | "right";
  model?: AutoMovieArchetypeCar.Model;
  tyre?: AutoMovieArchetypeCar.Tyre;
}

/** A sedan, hatchback, panel van or crew-cab pickup with a whole cabin. */
export function createCarArchetype(
  params: AutoMovieArchetypeCar.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCar.Affordance,
  AutoMovieArchetypeCar.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeCar.Dimension,
    IChoices
  >({
    family: "car",
    units: CAR_RECIPE_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          sedan: classOf("sedan", params),
          hatchback: classOf("hatchback", params),
          van: classOf("van", params),
          pickup: classOf("pickup", params),
        },
      },
      drive: { value: params.drive ?? "left", options: { left: {}, right: {} } },
    },
  });
  if (!dimensions.success) return dimensions;
  return compileCar(dimensions.value, params.id);
}

/** A class's bands, its read models and the tyres each is offered on. */
function classOf(
  kind: AutoMovieArchetypeCar.Kind,
  params: AutoMovieArchetypeCar.IParams,
): IAutoMovieModelOption<AutoMovieArchetypeCar.Dimension> {
  const models = Object.entries(CAR_MODELS.figures[kind]) as [
    AutoMovieArchetypeCar.Model,
    Partial<Record<AutoMovieArchetypeCar.Dimension, number>>,
  ][];
  return {
    bands: CAR_BANDS[kind],
    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          models.map(([model, figures]) => {
            const tyres = CAR_MODELS.tyres[model];
            return [
              model,
              {
                figures,
                bands: CAR_MODELS.ranges[model] ?? {},
                ...(tyres === undefined
                  ? {}
                  : {
                      choices: {
                        tyre: {
                          value: params.tyre,
                          options: Object.fromEntries(
                            Object.entries(tyres).map(([tyre, size]) => [
                              tyre,
                              { figures: size },
                            ]),
                          ),
                        },
                      },
                    }),
              },
            ];
          }),
        ),
      },
    },
  };
}

function compileCar(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeCar.Dimension,
    IChoices
  >,
  id: string | undefined,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCar.Affordance,
  AutoMovieArchetypeCar.Dimension
> {
  const { kind, drive } = dimensions.choices;
  const layout = layoutCar(
    kind,
    drive === "left" ? 1 : -1,
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeCar.Dimension, number>
    >,
  );
  const groups: readonly ICarGroup[] = [
    declareCarShell(layout),
    declareCarRear(layout),
    declareCarWheels(layout),
    declareCarDoors(layout),
    declareCarSeats(layout),
    declareCarControls(layout),
  ];
  return AutoMovieArchetype.compile({
    id,
    name: kind,
    dimensions,
    parts: groups.flatMap((group) => group.parts),
    connections: groups.flatMap((group) => group.connections ?? []),
    joints: groups.flatMap((group) => group.joints ?? []),
    sites: groups.flatMap((group) => group.sites ?? []),
    physics: {
      mass: layout.d.mass,
      material: "composite",
      acoustic: "metal",
    },
  });
}
