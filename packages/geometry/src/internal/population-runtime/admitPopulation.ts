import type {
  IAutoMovieExplicitInstanceTransform,
  IAutoMovieInstanceVariation,
  IAutoMoviePopulationDesign,
  IAutoMoviePopulationLayout,
  IAutoMovieWorldRoute,
} from "@automovie/interface";

import type { IPopulationPreparedLayouts } from "../population-formation/IPopulationPreparedLayouts";
import type { TellPopulation } from "./TellPopulation";
import { admitPopulationHeroes } from "./admitPopulationHeroes";
import { admitPopulationRoom } from "./admitPopulationRoom";
import { refusePopulation } from "./refusePopulation";

/**
 * The population as it can be placed: as many members as have a place, each
 * drawn from a model that it declares, with the heroes that are among them. A
 * swatch that is missing leaves the models' own colours.
 *
 * Without `tell` the first fault throws. One that has no place at all always
 * throws, since nothing of it can be compiled.
 */
export function admitPopulation(
  population: IAutoMoviePopulationDesign,
  routes: readonly IAutoMovieWorldRoute[],
  tell?: TellPopulation,
  prepared?: IPopulationPreparedLayouts,
): IAutoMoviePopulationDesign &
  Required<Pick<IAutoMoviePopulationDesign, "variation" | "heroes">> {
  const name: string = `Population "${population.id}"`;
  const say: TellPopulation = tell ?? refusePopulation;
  const room = admitPopulationRoom(population, routes, say, tell, prepared);
  const { count } = room;
  if (!(count >= 1)) throw new RangeError(`${name} has no member to place.`);

  const prototypes = population.prototypes?.map((prototype, index) => {
    if (prototype.weight >= 0 && prototype.weight < Infinity) return prototype;
    say({
      kind: "range",
      path: `prototypes[${index}].weight`,
      message: `${name} prototype "${prototype.id}" has weight ${prototype.weight}; a weight is a finite number of zero or more. It is never drawn.`,
      value: prototype.weight,
    });
    return { ...prototype, weight: 0 };
  });

  let layout: IAutoMoviePopulationLayout = population.layout;
  let placed: readonly IAutoMovieExplicitInstanceTransform[] = [];
  if (room.blocks === undefined && layout.kind === "explicit") {
    const known: ReadonlySet<string> = new Set([
      "default",
      ...(prototypes ?? []).map(({ id }): string => id),
    ]);
    const transforms = layout.transforms.map(
      (transform, slot): IAutoMovieExplicitInstanceTransform => {
        const { prototype, ...rest } = transform;
        if (slot >= count || prototype === undefined || known.has(prototype))
          return transform;
        say({
          kind: "type",
          path: `layout.transforms[${slot}].prototype`,
          message: `${name} slot ${slot} references missing prototype "${prototype}". It is drawn by weight.`,
          value: prototype,
        });
        return rest;
      },
    );
    layout = { ...layout, transforms };
    placed = transforms.slice(0, count);
  }

  let variation: IAutoMovieInstanceVariation = population.variation ?? {
    scale: { min: 1, max: 1 },
    palette: ["#ffffff"],
    tint: true,
    traits: [],
  };
  if (variation.palette.length === 0) {
    const own: number = placed.filter(
      ({ palette }): boolean => palette !== undefined,
    ).length;
    if (own < count) {
      say({
        kind: "coverage",
        path: "variation.palette",
        message:
          `${name} has an empty palette. ` +
          (own === 0
            ? "The models keep their own colours."
            : "Members without a colour of their own are white."),
        value: variation.palette,
      });
      // White multiplies to the model's own colours. A member's own swatch must not begin to multiply.
      variation = {
        ...variation,
        palette: ["#ffffff"],
        ...(own === 0 && { tint: true }),
      };
    }
  }
  return {
    ...population,
    ...room,
    layout,
    variation,
    ...(prototypes && { prototypes }),
    heroes: admitPopulationHeroes({ ...population, count }, say),
  };
}
