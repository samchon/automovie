import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSkateboard } from "../../sport/equipment/AutoMovieArchetypeSkateboard";
import { SKATEBOARD_ESTIMATES } from "./SKATEBOARD_ESTIMATES";

/**
 * A deck on two trucks half a wheelbase before and behind its middle, two wheels
 * on each truck's axle, the nose toward -Z.
 */
export function declareSkateboard(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeSkateboard.Dimension,
    { model: AutoMovieArchetypeSkateboard.Model }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSkateboard.Affordance,
  AutoMovieArchetypeSkateboard.Dimension
> {
  const { width, length, wheelbase, thickness, truck, wheel, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeSkateboard.Dimension, number>
    >;
  const radius: number = wheel / 2;
  const tread: number = SKATEBOARD_ESTIMATES.wheel;
  const baseplate: number = SKATEBOARD_ESTIMATES.baseplate;
  const trucks = [
    { end: "front", stance: "frontStance", z: -wheelbase / 2 },
    { end: "back", stance: "rearStance", z: wheelbase / 2 },
  ] as const;
  const wheels = trucks.flatMap(
    ({ end, z }) =>
      [
        { name: `wheel-${end}-left`, side: 1, z },
        { name: `wheel-${end}-right`, side: -1, z },
      ] as const,
  );
  const up = { x: 0, y: 1, z: 0 } as const;
  return {
    id,
    name: `skateboard ${dimensions.choices.model}`,
    dimensions,
    parts: [
      {
        id: "deck",
        color: "#c8a77a",
        shape: { type: "box", width, height: thickness, depth: length },
      },
      ...trucks.map(
        ({ end }): IAutoMovieModelElement => ({
          id: `truck-${end}`,
          color: "#9aa1a8",
          shape: {
            type: "box",
            width: width - 2 * tread,
            height: truck,
            depth: baseplate,
          },
        }),
      ),
      ...wheels.map(
        ({ name, side, z }): IAutoMovieModelElement => ({
          id: name,
          color: "#f2efe6",
          shape: {
            type: "strut",
            radius,
            from: {
              part: null,
              offset: { x: side * (width / 2 - tread), y: radius, z },
            },
            to: {
              part: null,
              offset: { x: (side * width) / 2, y: radius, z },
            },
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: radius + truck } },
        child: { part: "deck", align: { y: "min" } },
      },
      ...trucks.map(
        ({ end, z }): IAutoMovieModelConnection => ({
          parent: { part: "deck", align: { y: "min" }, offset: { z } },
          child: { part: `truck-${end}`, align: { y: "max" } },
        }),
      ),
    ],
    sites: [
      ...wheels.map(
        ({
          name,
          side,
          z,
        }): IAutoMovieModelSite<AutoMovieArchetypeSkateboard.Affordance> => ({
          id: name,
          kind: "ledge",
          at: {
            part: null,
            offset: { x: side * (width / 2 - tread / 2), z },
          },
          length: tread,
        }),
      ),
      ...trucks.map(
        ({
          stance,
          z,
        }): IAutoMovieModelSite<AutoMovieArchetypeSkateboard.Affordance> => ({
          id: stance,
          kind: "surface",
          at: { part: "deck", align: { y: "max" }, offset: { z } },
          width,
          depth: baseplate,
        }),
      ),
      {
        id: "deck",
        kind: "surface",
        at: { part: "deck", align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "nose",
        kind: "ledge",
        at: {
          part: "deck",
          align: { y: "max", z: "min" },
          facing: { out: up, along: { x: -1, y: 0, z: 0 } },
        },
        length: width,
      },
      {
        id: "tail",
        kind: "ledge",
        at: { part: "deck", align: { y: "max", z: "max" } },
        length: width,
      },
      {
        id: "tailStrike",
        kind: "ledge",
        at: { part: "deck", align: { y: "min", z: "max" } },
        length: width,
      },
      {
        // Half a wheel's diameter between the ball of the foot and the rear
        // edge.
        id: "tailStance",
        kind: "surface",
        at: {
          part: "deck",
          align: { y: "max", z: "max" },
          offset: { z: -radius },
        },
        width,
        depth: wheel,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
