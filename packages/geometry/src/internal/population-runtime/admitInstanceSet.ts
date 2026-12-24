import type {
  IAutoMovieExplicitInstanceTransform,
  IAutoMovieInstanceSetDesign,
  IAutoMovieInstanceSetLayout,
  IAutoMovieInstanceVariation,
  IAutoMovieWorldRoute,
} from "@automovie/interface";

import type { TellPopulation } from "./TellPopulation";
import { instanceRoom } from "./instanceRoom";
import { refusePopulation } from "./refusePopulation";

/**
 * The instance set as it can be placed: as many members as have a place, each
 * drawn from a model that the set declares. A grid and a lattice continue past
 * their last place, so they keep every member. A swatch that is missing leaves
 * the models' own colours.
 *
 * Without `tell` the first fault throws. A set that has no place at all always
 * throws, since nothing of it can be compiled.
 */
export function admitInstanceSet(
  set: IAutoMovieInstanceSetDesign,
  route: IAutoMovieWorldRoute | null,
  tell?: TellPopulation,
): IAutoMovieInstanceSetDesign {
  const name: string = `Instance set "${set.id}"`;
  const say: TellPopulation = tell ?? refusePopulation;
  const room: number = instanceRoom(set.layout, route);
  let count: number = set.count;
  if (set.layout.kind === "along-route" && room === 0)
    throw new RangeError(`${name} references unavailable route "${set.layout.route}".`);
  if (!(Math.min(count, room) >=
    1))
    throw new RangeError(`${name} has no member to place.`);
  if (count > room) {
    if (set.layout.kind === "grid" || set.layout.kind === "lattice")
      tell?.({
        kind: "range",
        path: "count",
        message: `${name} lays ${count} members in a ${set.layout.kind} of ${room} places. The others continue it.`,
        value: count,
      });
    else {
      count = room;
      if (set.layout.kind === "along-route")
        say({
          kind: "range",
          path: "layout.route",
          message: `${name} route "${set.layout.route}" must have non-zero length. One member stands on its point.`,
          value: set.layout.route,
        });
      else
        say({
          kind: "coverage",
          path: "layout.transforms",
          message: `${name} has ${set.count} members, and slot ${room} has no explicit transform. ${room} are placed.`,
          value: room,
        });
    }
  }

  const prototypes = set.prototypes?.map((prototype, index) => {
    if (prototype.weight >= 0 && prototype.weight < Infinity) return prototype;
    say({
      kind: "range",
      path: `prototypes[${index}].weight`,
      message: `${name} prototype "${prototype.id}" has weight ${prototype.weight}; a weight is a finite number of zero or more. It is never drawn.`,
      value: prototype.weight,
    });
    return { ...prototype, weight: 0 };
  });

  let layout: IAutoMovieInstanceSetLayout = set.layout;
  let variation: IAutoMovieInstanceVariation = set.variation;
  const placed: readonly IAutoMovieExplicitInstanceTransform[] =
    layout.kind === "explicit" ? layout.transforms.slice(0, count) : [];
  if (layout.kind === "explicit") {
    const known: ReadonlySet<string> = new Set([
      "default",
      ...(prototypes ?? []).map(({ id }): string => id),
    ]);
    layout = {
      ...layout,
      transforms: layout.transforms.map((
        transform,
        slot,
      ): IAutoMovieExplicitInstanceTransform => {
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
      }),
    };
  }
  if (variation.palette.length === 0) {
    const own: number = placed.filter(
      ({ palette }): boolean => palette !== undefined,
    ).length;
    if (own < count) {
      say({
        kind: "coverage",
        path: "variation.palette",
        message: `${name} has an empty palette. ` +
          (own === 0 ? "The models keep their own colours." : "Members without a colour of their own are white."),
        value: variation.palette,
      });
      // White multiplies to the model's own colours. A member's own swatch must not begin to multiply.
      variation =
        { ...variation, palette: ["#ffffff"], ...(own === 0 && { tint: true }) };
    }
  }
  return {
    ...set,
    count,
    layout,
    variation,
    ...(prototypes && { prototypes }),
  };
}
