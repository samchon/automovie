import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { CAR_BANDS } from "./CAR_BANDS";
import { CAR_MODELS } from "./CAR_MODELS";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import { layoutCarBody } from "./layoutCarBody";
import { shellCarBody } from "./shellCarBody";
import { wheelsCarBody } from "./wheelsCarBody";
import { controlsCarCabin } from "./controlsCarCabin";
import { doorsCarCabin } from "./doorsCarCabin";
import { seatsCarCabin } from "./seatsCarCabin";
import { buildCarRear } from "./buildCarRear";
import { CAR_RECIPE_UNITS } from "./CAR_RECIPE_UNITS";
import { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";

/**
 * Builds a car: a sedan, hatchback, panel van or crew-cab pickup, with doors,
 * windows, a bonnet and a boot, tailgate or sliding door that open, reclining
 * seats, the driver's controls, and road wheels that steer and spin.
 */
export function createCarArchetype(
  params: AutoMovieArchetypeCar.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCar.Affordance,
  AutoMovieArchetypeCar.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeCar.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCar.Dimension>(
      "car",
      CAR_RECIPE_UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeCar.Kind = params.kind;
  const side: number = (params.drive ?? "left") === "left" ? 1 : -1;
  // One read model of the class, then one of the tyres it is offered on; its own ranges join the class's bands, and its figures are laid over the draw.
  const model: ICreateCarModel = draw.model<AutoMovieArchetypeCar.Model>(
    "model",
    params.model,
    CAR_MODELS.figures[kind],
  );
  const fitted: ICreateCarFitted = draw.model<AutoMovieArchetypeCar.Tyre>(
    "tyre",
    params.tyre,
    CAR_MODELS.tyres[model.name!],
  );
  const drawn: Partial<Record<AutoMovieArchetypeCar.Dimension, number>> =
    draw.dimensions(
      {
        ...CAR_BANDS[kind],
        ...CAR_MODELS.ranges[model.name!],
      },
      CAR_BANDS,
    );
  const d: Partial<Record<AutoMovieArchetypeCar.Dimension, number>> = {
    ...drawn,
    ...model.figures,
    ...fitted.figures,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: kind,
    draw,
  });
  const layout: ICarBodyLayout = layoutCarBody(kind, side, d);
  shellCarBody(builder, layout);
  buildCarRear(builder, layout);
  wheelsCarBody(builder, layout);
  doorsCarCabin(builder, layout);
  seatsCarCabin(builder, layout);
  controlsCarCabin(builder, layout);
  return builder.build(d.mass!, { rests: "rubber", ground: "asphalt" });
}

interface ICreateCarModel {
  name: AutoMovieArchetypeCar.Model | undefined;
  figures: Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>;
}

interface ICreateCarFitted {
  figures: Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>;
}
