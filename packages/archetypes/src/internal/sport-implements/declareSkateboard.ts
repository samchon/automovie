import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSkateboard } from "../../models/sport/equipment/AutoMovieArchetypeSkateboard";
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
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { wheel: 1 } }] },
    { wheel },
  );
  const tread: number = SKATEBOARD_ESTIMATES.wheel;
  const baseplate: number = SKATEBOARD_ESTIMATES.baseplate;
  const fore: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: -0.5, powers: { wheelbase: 1 } }] },
    { wheelbase },
  );
  const aft: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { wheelbase: 1 } }] },
    { wheelbase },
  );
  const hanger: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { width: 1 } }, { factor: -2 * tread }] },
    { width },
  );
  const inboard: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: -0.5, powers: { wheel: 1 } }] },
    { wheel },
  );
  const trucks = [
    { end: "front", stance: "frontStance", z: fore },
    { end: "back", stance: "rearStance", z: aft },
  ] as const;
  // Each axle runs from its truck's end out through the wheel's tread.
  const wheels = trucks.flatMap(
    ({ end }) =>
      [
        { name: `wheel-${end}-left`, truck: `truck-${end}`, side: "max", out: 1 },
        {
          name: `wheel-${end}-right`,
          truck: `truck-${end}`,
          side: "min",
          out: -1,
        },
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
            width: hanger,
            height: truck,
            depth: baseplate,
          },
        }),
      ),
      ...wheels.map(
        ({ name, truck: carrier, side, out }): IAutoMovieModelElement => ({
          id: name,
          color: "#f2efe6",
          shape: {
            type: "strut",
            radius,
            from: { part: carrier, align: { x: side, y: "min" } },
            to: {
              part: carrier,
              align: { x: side, y: "min" },
              offset: { x: out * tread },
            },
          },
        }),
      ),
    ],
    stands: true,
    connections: [
      {
        parent: { part: null, offset: { y: truck } },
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
        }): IAutoMovieModelSite<AutoMovieArchetypeSkateboard.Affordance> => ({
          id: name,
          kind: "ledge",
          at: { part: name },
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
          offset: { z: inboard },
        },
        width,
        depth: wheel,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
