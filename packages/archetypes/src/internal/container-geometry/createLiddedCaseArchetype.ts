import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeLiddedCase } from "../../models/props/container/AutoMovieArchetypeLiddedCase";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { touching } from "../contact-surfaces/touching";
import { LIDDED_CASE_BUILD } from "./LIDDED_CASE_BUILD";
import { LIDDED_CASE_COLORS } from "./LIDDED_CASE_COLORS";
import { LIDDED_CASE_UNITS } from "./LIDDED_CASE_UNITS";
import { declareCaseFittings } from "./declareCaseFittings";

const SIDES = [
  { id: "left", edge: "max", out: 1 },
  { id: "right", edge: "min", out: -1 },
] as const;
const ENDS = [
  { id: "back", edge: "min" },
  { id: "front", edge: "max" },
] as const;

/**
 * Five boards round a room and a sixth hinged along the top of the back, with
 * two latches at the front and strips along the upright edges.
 */
export function createLiddedCaseArchetype(
  params: AutoMovieArchetypeLiddedCase.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLiddedCase.Affordance,
  AutoMovieArchetypeLiddedCase.Dimension
> {
  type Dimension = AutoMovieArchetypeLiddedCase.Dimension;
  const { location, id: named, model, build: made, colors: chosen, ...fixed } = params;
  const build = { ...LIDDED_CASE_BUILD, ...made };
  const colors = { ...LIDDED_CASE_COLORS, ...chosen };
  const fittings = declareCaseFittings(build, colors.fittings);
  type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const wall = { dimension: "wall" } as const;
  const mass = { dimension: "mass" } as const;
  const within = (size: Value): Value => ({
    operator: "-",
    left: size,
    right: { operator: "*", left: 2, right: wall },
  });
  const inner = {
    width: within(width),
    depth: within(depth),
    height: within(height),
  };
  const board = (
    id: string,
    size: { width: Value; height: Value; depth: Value },
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id,
    shape: { type: "box", ...size },
    color: colors.boards,
  });
  // Keep board gauge, clear sizes and empty mass together on each stock case.
  const row = (inside: number, gauge: number, kilograms: number) => ({
    figures: {
      width: inside + 2 * gauge,
      height: 0.4 + 2 * gauge,
      depth: 0.4 + 2 * gauge,
      wall: gauge,
      mass: kilograms,
    },
  });
  return {
    type: "model",
    location,
    id: named ?? "liddedCase",
    name: "lidded case",
    draw: {
      family: "liddedCase",
      units: LIDDED_CASE_UNITS,
      seed,
      fixed,
      choices: {
        model: {
          value: model,
          options: {
            thon60: row(0.6, 0.007, 10.5),
            flyht120: row(1.2, 0.01, 25.6),
            specimen: {
              limits: authoredLimits(LIDDED_CASE_UNITS, {
                width: "The case has a width.",
                height: "The case has a height.",
                depth: "The case has a depth.",
                mass: "The case has a mass.",
                wall: "The boards have a thickness.",
              }),
            },
          },
        },
      },
      constraints: (["width", "height", "depth"] as const).map((size) => ({
        terms: { [size]: 1, wall: -2 },
        minimum: 0,
        reason: "The boards leave a room between them.",
      })),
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
      ...fittings.parts,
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
      ...fittings.connections,
    ],
    joints: [
      {
        id: "lid",
        kind: "hinge",
        at: {
          part: "back",
          align: { y: "max", z: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["lid", ...fittings.keepers],
        travel: build.opening,
      },
      ...fittings.joints,
    ],
    sites: touching([
      {
        id: "inside",
        at: { part: "floor", align: { y: "max" } },
        ...inner,
        gate: "lid",
        retention: "lid-closed",
      },
      { id: "top", outline: "face", at: { part: "lid", align: { y: "max" } } },
      {
        id: "label",
        at: { part: "lid", align: { y: "max" } },
        width,
        depth,
      },
      {
        id: "lidGrip",
        symmetry: "none",
        at: {
          part: "lid",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: wall,
        length: width,
      },
      ...fittings.sites,
      ...SIDES.map(
        (
          side,
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeLiddedCase.Affordance>, Dimension> => ({
          id: `${side.id}Grip`,
          symmetry: "none",
          at: {
            part: side.id,
            align: { x: side.edge },
            facing: {
              out: { x: side.out, y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          length: depth,
        }),
      ),
    ]),
    rig: {
      ...fittings.rig,
      symmetries: sidesAlike([
        ["leftGrip", "rightGrip"],
        ["leftLatch", "rightLatch"],
        ["leftLatchGrip", "rightLatchGrip"],
      ]),
    },
    physics: { mass, material: "wood" },
  };
}
