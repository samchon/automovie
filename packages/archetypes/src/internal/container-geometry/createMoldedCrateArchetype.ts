import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeMoldedCrate } from "../../models/props/container/AutoMovieArchetypeMoldedCrate";
import { SCENIC_CONTAINER_NAMES } from "./SCENIC_CONTAINER_NAMES";
import { declareScenicSupport } from "./declareScenicSupport";
import { drawScenicContainer } from "./drawScenicContainer";

const COLOR: string = "#435b64";
const SIDES = [
  { sign: -1, edge: "min" },
  { sign: 1, edge: "max" },
] as const;

/** The ribs of a front or back wall, the outer two at its ends. */
const RIBS: number = 6;

/** The ribs of a side wall, whose corners the front and back walls hold. */
const INNER_RIBS: number = 4;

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
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
    values: Parameters<typeof AutoMovieCoreModelCompiler.derive>[1],
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  const floor: number = law([{ factor: 0.12, powers: { height: 1 } }], {
    height,
  });
  const rail: number = law([{ factor: 0.1, powers: { height: 1 } }], {
    height,
  });
  // The lesser of the two spans: the width, exchanged for the depth above it.
  const gap: number = law(
    [
      { factor: 1, powers: { width: 1 } },
      { factor: -1, powers: { depth: 1 } },
    ],
    { width, depth },
  );
  const least: number = law(
    [
      { factor: 1, powers: { width: 1 } },
      { factor: -1, powers: { width: 1 }, above: { gap: 0 } },
      { factor: 1, powers: { depth: 1 }, above: { gap: 0 } },
    ],
    { width, depth, gap },
  );
  const wall: number = law([{ factor: 0.06, powers: { least: 1 } }], {
    least,
  });
  const post: number = law(
    [
      { factor: 1, powers: { height: 1 } },
      { factor: -1, powers: { rail: 1 } },
      { factor: -1, powers: { floor: 1 } },
    ],
    { height, rail, floor },
  );
  const rib = (id: string): IAutoMovieModelElement => ({
    id,
    shape: { type: "box", width: wall, height: post, depth: wall },
    color: COLOR,
  });
  const short = (size: number, walls: number): number =>
    law(
      [
        { factor: 1, powers: { size: 1 } },
        { factor: -walls, powers: { wall: 1 } },
      ],
      { size, wall },
    );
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
            depth: short(depth, 2),
          },
          color: COLOR,
        },
        rib(`rib-x-${sign}`),
        rib(`rib-z-${sign}`),
      ]),
    ],
    repeats: SIDES.flatMap(({ sign, edge }): IAutoMovieModelRepeat[] => [
      {
        parts: [`rib-x-${sign}`],
        at: { part: "floor", align: { y: "max", z: edge } },
        course: {
          type: "line",
          along: "x",
          align: "center",
          length: short(width, 1),
        },
        count: RIBS,
      },
      {
        parts: [`rib-z-${sign}`],
        at: { part: "floor", align: { x: edge, y: "max" } },
        course: {
          type: "line",
          along: "z",
          align: "center",
          length: short(depth, 1),
          space: "evenly",
        },
        count: INNER_RIBS,
        first: 1,
      },
    ]),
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
        {
          parent: { part: null },
          child: { part: `rib-x-${sign}`, align: { y: "min", z: edge } },
        },
        {
          parent: { part: null },
          child: { part: `rib-z-${sign}`, align: { x: edge, y: "min" } },
        },
      ]),
    ],
    sites: [
      declareScenicSupport(
        "inside",
        "floor",
        SIDES.flatMap(({ sign }) => [
          `rib-x-${sign}`,
          `rib-z-${sign}`,
        ]),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  });
}
