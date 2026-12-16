import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import type { ICarDraw } from "./ICarDraw";
import type { ICarSnapshot } from "./ICarSnapshot";
import { buildCarRear } from "./buildCarRear";
import { controlsCarCabin } from "./controlsCarCabin";
import { doorsCarCabin } from "./doorsCarCabin";
import { layoutCarBody } from "./layoutCarBody";
import { seatsCarCabin } from "./seatsCarCabin";
import { shellCarBody } from "./shellCarBody";
import { wheelsCarBody } from "./wheelsCarBody";

/**
 * Publish the ordered body, rear, wheels, doors, seats and controls. Wheels
 * reuse and extend the layout a reader already demanded for the same draw.
 */
export function buildCarArchetype(
  car: ICarDraw,
  id: string | undefined,
  facts: Pick<ICarSnapshot, "shell" | "centres" | "rows"> = {},
): AutoMovieArchetype<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension> {
  const { kind, draw, side, d } = car;
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id,
    name: kind,
    draw,
  });
  const layout: ICarBodyLayout = layoutCarBody(kind, side, d, facts.shell);
  shellCarBody(builder, layout);
  buildCarRear(builder, layout);
  wheelsCarBody(builder, layout, facts);
  doorsCarCabin(builder, layout);
  seatsCarCabin(builder, layout);
  controlsCarCabin(builder, layout);
  return builder.build(d.mass!, { rests: "rubber", ground: "asphalt" });
}
