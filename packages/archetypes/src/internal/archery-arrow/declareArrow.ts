import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeArrow } from "../../models/archery/AutoMovieArchetypeArrow";
import { touching } from "../contact-surfaces/touching";
import { ARROW_COLORS } from "./ARROW_COLORS";

/** The vanes of an arrow's fletching, a third of a turn apart. */
const VANES: readonly number[] = [0, 1, 2];

/**
 * One wooden shaft upright on its nock, its point on top, with the head and the
 * three feathers whose sizes its author gives.
 */
export function declareArrow(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeArrow.Dimension>,
  params: AutoMovieArchetypeArrow.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeArrow.Affordance,
  AutoMovieArchetypeArrow.Dimension
> {
  const colors = { ...ARROW_COLORS, ...params.colors };
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const pinch = { dimension: "pinch" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const pinched = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  const headed: boolean = params.head !== undefined;
  const head = {
    part: headed ? "head" : "shaft",
    align: { y: "max" },
  } as const;
  const wood = headed
    ? ({
        operator: "-",
        left: length,
        right: { dimension: "headLength" },
      } as const)
    : length;
  const half = {
    operator: "*",
    left: 0.5,
    right: { dimension: "headWidth" },
  } as const;
  const back = {
    operator: "*",
    left: -0.5,
    right: { dimension: "headWidth" },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "arrow",
    name: "arrow",
    draw,
    parts: [
      {
        id: "shaft",
        color: colors.shaft,
        surface: "wood",
        shape: { type: "cylinder", radius, height: wood },
      },
      // A four-sided point on the shaft's end.
      ...(headed
        ? ([
            {
              id: "head",
              color: colors.head,
              surface: "steel",
              mass: { dimension: "headMass" },
              shape: {
                type: "convex",
                points: [
                  { x: half, y: 0, z: 0 },
                  { x: 0, y: 0, z: half },
                  { x: back, y: 0, z: 0 },
                  { x: 0, y: 0, z: back },
                  { x: 0, y: { dimension: "headLength" }, z: 0 },
                ],
              },
            },
          ] as const)
        : []),
      ...(params.fletching === undefined
        ? []
        : VANES.map(
            (vane) =>
              ({
                id: `vane-${vane}`,
                color: colors.feathers,
                mass: {
                  operator: "/",
                  left: { dimension: "featherMass" },
                  right: VANES.length,
                },
                shape: {
                  type: "box",
                  width: { dimension: "featherThickness" },
                  height: { dimension: "featherLength" },
                  depth: { dimension: "featherHeight" },
                },
              }) as const,
          )),
    ],
    connections: [
      { parent: { part: null }, child: { part: "shaft", align: { y: "min" } } },
      ...(headed
        ? ([
            {
              parent: { part: "shaft", align: { y: "max" } },
              child: { part: "head", align: { y: "min" } },
            },
          ] as const)
        : []),
      ...(params.fletching === undefined
        ? []
        : VANES.map(
            (vane) =>
              ({
                parent: {
                  part: "shaft",
                  align: { y: "min" },
                  offset: { y: { dimension: "featherPlace" } },
                  turn: { y: (360 * vane) / VANES.length },
                  reach: { z: radius },
                },
                child: { part: `vane-${vane}`, align: { y: "min", z: "min" } },
              }) as const,
          )),
    ],
    // The pinch at the nock lies on the wood, behind a head.
    relations: [{ type: "inside", things: [{ site: "nockGrip" }], of: "shaft" }],
    sites: touching([
      {
        id: "nock",
        kind: "socket",
        at: {
          part: "shaft",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      {
        id: "nockGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: pinch },
          facing: pinched,
        },
        grip: "precision",
        aperture: diameter,
        length: pinch,
      },
      {
        id: "shaft",
        kind: "handle",
        symmetry: "round",
        at: { part: "shaft", facing: pinched },
        grip: "precision",
        aperture: diameter,
        length: wood,
      },
      { id: "point", kind: "surface", direction: "along", at: head },
      { id: "tip", kind: "surface", direction: "along", at: head },
    ]),
    physics: {
      mass,
      material: "wood",
      rests: "wood",
      ground: params.ground,
      ...(params.dragCoefficient === undefined
        ? {}
        : {
            drag: {
              coefficient: { dimension: "dragCoefficient" },
              area: { type: "circle", diameter },
            },
          }),
    },
  };
}
