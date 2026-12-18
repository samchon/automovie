import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeLiddedCase } from "../../models/props/container/AutoMovieArchetypeLiddedCase";
import { LIDDED_CASE_BANDS } from "./LIDDED_CASE_BANDS";
import { LIDDED_CASE_UNITS } from "./LIDDED_CASE_UNITS";

/** Phenol brown. */
const COLOR: string = "#4a3328";

/**
 * Where a case's stop hinge holds the lid, degrees: Adam Hall 2508, 95 degrees
 * (https://www.bax-shop.co.uk/flight-case-materials/flight-case-hinges).
 */
const STOP: number = 95;

const SIDES = [
  { id: "left", edge: "max", out: 1 },
  { id: "right", edge: "min", out: -1 },
] as const;
const ENDS = [
  { id: "back", edge: "min" },
  { id: "front", edge: "max" },
] as const;

/** Five boards round a room, and a sixth hinged along the top of the back. */
export function createLiddedCaseArchetype(
  params: AutoMovieArchetypeLiddedCase.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLiddedCase.Affordance,
  AutoMovieArchetypeLiddedCase.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "liddedCase",
    units: LIDDED_CASE_UNITS,
    seed,
    fixed: params,
    bands: LIDDED_CASE_BANDS,
  });
  if (!dimensions.success) return dimensions;
  const { width, height, depth, wall, mass } = dimensions.value
    .values as Readonly<
    Record<AutoMovieArchetypeLiddedCase.Dimension, number>
  >;
  const within = (size: number): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 1, powers: { size: 1 } },
          { factor: -2, powers: { wall: 1 } },
        ],
      },
      { size, wall },
    );
  const inner: { width: number; depth: number; height: number } = {
    width: within(width),
    depth: within(depth),
    height: within(height),
  };
  const board = (
    id: string,
    size: { width: number; height: number; depth: number },
  ): IAutoMovieModelElement => ({
    id,
    shape: { type: "box", ...size },
    color: COLOR,
  });
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "lidded case",
    dimensions: dimensions.value,
    parts: [
      board("floor", { width, height: wall, depth }),
      ...SIDES.map(({ id }) =>
        board(id, { width: wall, height: inner.height, depth }),
      ),
      ...ENDS.map(({ id }) =>
        board(id, { width: inner.width, height: inner.height, depth: wall }),
      ),
      board("lid", { width, height: wall, depth }),
    ],
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
      ...SIDES.map(
        ({ id, edge }): IAutoMovieModelConnection => ({
          parent: { part: "floor", align: { x: edge, y: "max" } },
          child: { part: id, align: { x: edge, y: "min" } },
        }),
      ),
      ...ENDS.map(
        ({ id, edge }): IAutoMovieModelConnection => ({
          parent: { part: "floor", align: { y: "max", z: edge } },
          child: { part: id, align: { y: "min", z: edge } },
        }),
      ),
      {
        parent: { part: "back", align: { y: "max", z: "min" } },
        child: { part: "lid", align: { y: "min", z: "min" } },
      },
    ],
    joints: [
      {
        id: "hinge",
        kind: "hinge",
        at: {
          part: "back",
          align: { y: "max", z: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["lid"],
        travel: STOP,
      },
    ],
    sites: [
      {
        id: "inside",
        kind: "cavity",
        at: { part: "floor", align: { y: "max" } },
        ...inner,
        gate: "hinge",
        retention: "lid-closed",
      },
      { id: "top", kind: "stack-top", at: { part: "lid", align: { y: "max" } } },
      {
        id: "label",
        kind: "surface",
        at: { part: "lid", align: { y: "max" } },
        width,
        depth,
      },
      {
        id: "lid",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "lid",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: wall,
        length: width,
      },
      ...SIDES.map(
        (side): IAutoMovieModelSite<AutoMovieArchetypeLiddedCase.Affordance> => ({
          id: side.id,
          kind: "handle",
          symmetry: "none",
          at: {
            part: side.id,
            align: { x: side.edge },
            facing: {
              out: { x: side.out, y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          grip: "two-hand",
          length: depth,
        }),
      ),
    ],
    physics: { mass, material: "wood" },
  });
}
