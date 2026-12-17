import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeMoldedCrate } from "../../props/container/AutoMovieArchetypeMoldedCrate";
import { SCENIC_CONTAINER_NAMES } from "./SCENIC_CONTAINER_NAMES";
import { declareScenicSupport } from "./declareScenicSupport";
import { drawScenicContainer } from "./drawScenicContainer";

const COLOR: string = "#435b64";
const SIDES = [
  { sign: -1, edge: "min" },
  { sign: 1, edge: "max" },
] as const;

/** A wall's six ribs as shares of its span either side of its middle. */
const RIBS: readonly number[] = [-0.5, -0.3, -0.1, 0.1, 0.3, 0.5];

/** The ribs of a side wall, whose corners the front and back walls hold. */
const INNER_RIBS: readonly number[] = [1, 2, 3, 4];

/** An open crate with a solid floor, ribbed walls and a rail round its rim. */
export function createMoldedCrateArchetype(
  params: AutoMovieArchetypeMoldedCrate.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeMoldedCrate.Affordance,
  AutoMovieArchetypeMoldedCrate.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawScenicContainer("moldedCrate", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { width, depth, height, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeMoldedCrate.Dimension, number>
  >;
  const floor: number = height * 0.12;
  const rail: number = height * 0.1;
  const wall: number = Math.min(width, depth) * 0.06;
  const rib = (id: string): IAutoMovieModelElement => ({
    id,
    shape: {
      type: "box",
      width: wall,
      height: height - rail - floor,
      depth: wall,
    },
    color: COLOR,
  });
  return AutoMovieArchetype.compile({
    id: params.id,
    name: SCENIC_CONTAINER_NAMES.moldedCrate,
    dimensions: dimensions.value,
    parts: [
      {
        id: "floor",
        shape: { type: "box", width, height: floor, depth },
        color: COLOR,
      },
      ...SIDES.flatMap(({ sign }): IAutoMovieModelElement[] => [
        {
          id: `rim-x-${sign}`,
          shape: { type: "box", width, height: rail, depth: wall },
          color: COLOR,
        },
        {
          id: `rim-z-${sign}`,
          shape: {
            type: "box",
            width: wall,
            height: rail,
            depth: depth - 2 * wall,
          },
          color: COLOR,
        },
        ...RIBS.map((_, step) => rib(`rib-x-${sign}-${step}`)),
        ...INNER_RIBS.map((step) => rib(`rib-z-${sign}-${step}`)),
      ]),
    ],
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
      ...SIDES.flatMap(({ sign, edge }): IAutoMovieModelConnection[] => [
        {
          parent: {
            part: "floor",
            align: { y: "min", z: edge },
            offset: { y: height },
          },
          child: { part: `rim-x-${sign}`, align: { y: "max", z: edge } },
        },
        {
          parent: {
            part: "floor",
            align: { x: edge, y: "min" },
            offset: { y: height },
          },
          child: { part: `rim-z-${sign}`, align: { x: edge, y: "max" } },
        },
        ...RIBS.map(
          (across, step): IAutoMovieModelConnection => ({
            parent: {
              part: "floor",
              align: { y: "max", z: edge },
              offset: { x: across * (width - wall) },
            },
            child: {
              part: `rib-x-${sign}-${step}`,
              align: { y: "min", z: edge },
            },
          }),
        ),
        ...INNER_RIBS.map(
          (step): IAutoMovieModelConnection => ({
            parent: {
              part: "floor",
              align: { x: edge, y: "max" },
              offset: { z: RIBS[step]! * (depth - wall) },
            },
            child: {
              part: `rib-z-${sign}-${step}`,
              align: { x: edge, y: "min" },
            },
          }),
        ),
      ]),
    ],
    sites: [
      declareScenicSupport(
        "inside",
        "floor",
        SIDES.flatMap(({ sign }) => [
          ...RIBS.map((_, step) => `rib-x-${sign}-${step}`),
          ...INNER_RIBS.map((step) => `rib-z-${sign}-${step}`),
        ]),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  });
}
