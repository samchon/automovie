import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeFireHydrant } from "../../models/architecture/structure/AutoMovieArchetypeFireHydrant";
import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { FIRE_HYDRANT_BORES } from "./FIRE_HYDRANT_BORES";
import type { IStreetFixtureChoices } from "./IStreetFixtureChoices";

/**
 * A barrel under its operating nut, with the pumper nozzle toward `+Z` and a
 * hose nozzle to either side, all three from the barrel's axis.
 */
export function declareFireHydrant(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStreetFixture.Dimension,
    IStreetFixtureChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFireHydrant.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  const { height, diameter, nozzleHeight, pumperReach, hoseReach, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeFireHydrant.Dimension, number>
    >;
  const { pumper, hose, nut } = FIRE_HYDRANT_BORES;
  const red: string = "#c8102e";
  const axis = { part: null, offset: { y: nozzleHeight } } as const;
  return {
    id,
    name: "fire hydrant",
    dimensions,
    parts: [
      {
        id: "barrel",
        color: red,
        shape: {
          type: "cylinder",
          radius: AutoMovieCoreModelCompiler.derive(
            { terms: [{ factor: 0.5, powers: { diameter: 1 } }] },
            { diameter },
          ),
          // Up to the operating nut.
          height: AutoMovieCoreModelCompiler.derive(
            {
              terms: [
                { factor: 1, powers: { height: 1 } },
                { factor: -nut },
              ],
            },
            { height },
          ),
        },
      },
      {
        id: "nut",
        color: "#8a8d91",
        shape: { type: "cylinder", radius: nut / 2, height: nut },
      },
      {
        id: "pumper",
        color: red,
        shape: {
          type: "strut",
          radius: pumper / 2,
          from: axis,
          to: { ...axis, reach: { z: pumperReach } },
        },
      },
      {
        id: "hose-left",
        color: red,
        shape: {
          type: "strut",
          radius: hose / 2,
          from: axis,
          to: { ...axis, reach: { x: hoseReach } },
        },
      },
      {
        id: "hose-right",
        color: red,
        shape: {
          type: "strut",
          radius: hose / 2,
          from: axis,
          to: {
            ...axis,
            reach: {
              x: AutoMovieCoreModelCompiler.derive(
                { terms: [{ factor: -1, powers: { hoseReach: 1 } }] },
                { hoseReach },
              ),
            },
          },
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "barrel", align: { y: "min" } },
      },
      {
        parent: { part: "barrel", align: { y: "max" } },
        child: { part: "nut", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "nut",
        kind: "knob",
        at: { part: "nut", align: { y: "max" } },
        carries: [],
      },
    ],
    sites: [
      {
        id: "pumper",
        kind: "socket",
        at: {
          part: "pumper",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "hoseLeft",
        kind: "socket",
        at: {
          part: "hose-left",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "hoseRight",
        kind: "socket",
        at: {
          part: "hose-right",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
