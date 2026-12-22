import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeLiddedCase } from "../../models/props/container/AutoMovieArchetypeLiddedCase";
import { LIDDED_CASE_BANDS } from "./LIDDED_CASE_BANDS";
import { LIDDED_CASE_UNITS } from "./LIDDED_CASE_UNITS";

/** Phenol brown. */
const COLOR: string = "#4a3328";

/**
 * Where a case's stop hinge holds the lid, degrees.
 *
 * @reference Bax Music, flight case hinges, Adam Hall 2508,
 *   https://www.bax-shop.co.uk/flight-case-materials/flight-case-hinges: its
 *   opening of 95 degrees.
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
  params: AutoMovieArchetypeLiddedCase.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLiddedCase.Affordance,
  AutoMovieArchetypeLiddedCase.Dimension
> {
  type Dimension = AutoMovieArchetypeLiddedCase.Dimension;
  type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const wall = { dimension: "wall" } as const;
  const mass = { dimension: "mass" } as const;
  const within = (size: Value): Value => ({
    operator: "-", left: size, right: { operator: "*", left: 2, right: wall },
  });
  const inner = { width: within(width), depth: within(depth), height: within(height) };
  const board = (
    id: string,
    size: { width: Value; height: Value; depth: Value },
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id,
    shape: { type: "box", ...size },
    color: COLOR,
  });
  // Keep board gauge, clear sizes and empty mass together on each stock case.
  const row = (inside: number, gauge: number, kilograms: number) => ({
    figures: {
      width: inside + 2 * gauge,
      height: 0.4 + 2 * gauge,
      depth: 0.4 + 2 * gauge,
      wall: gauge, mass: kilograms,
    },
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "liddedCase",
    name: "lidded case",
    draw: {
      family: "liddedCase",
      units: LIDDED_CASE_UNITS,
      seed,
      fixed: params,
      choices: {
        model: {
          value: params.model,
          options: {
            thon60: row(0.6, 0.007, 10.5),
            flyht120: row(1.2, 0.01, 25.6),
            specimen: {
              limits: {
                width: { ...LIDDED_CASE_BANDS.width, required: true },
                height: { ...LIDDED_CASE_BANDS.height, required: true },
                depth: { ...LIDDED_CASE_BANDS.depth, required: true },
                mass: { ...LIDDED_CASE_BANDS.mass, required: true },
                wall: { ...LIDDED_CASE_BANDS.wall, required: true },
              },
            },
          },
        },
      },
    },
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
        (side): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeLiddedCase.Affordance>, Dimension> => ({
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
  };
}
