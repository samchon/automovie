import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelRelation,
} from "@automovie/interface";

import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { TABLE_COLORS } from "./TABLE_COLORS";
import { touching } from "../contact-surfaces/touching";

type Dimension = AutoMovieArchetypeTable.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;

/** What stands under a top: its parts, how they meet it and how they lie. */
interface ISupport {
  parts: readonly Part[];
  connections: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    Dimension
  >[];
  relations: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelRelation<never>,
    Dimension
  >[];
}

const LEGS = [
  { id: "leg-front-left", x: "max", z: "max", dx: -1, dz: -1 },
  { id: "leg-front-right", x: "min", z: "max", dx: 1, dz: -1 },
  { id: "leg-back-left", x: "max", z: "min", dx: -1, dz: 1 },
  { id: "leg-back-right", x: "min", z: "min", dx: 1, dz: 1 },
] as const;
const PEDESTALS = [
  { id: "pedestal-left", x: "max", dx: -1 },
  { id: "pedestal-right", x: "min", dx: 1 },
] as const;

/** A top with its four edges at its height, and what carries it. */
export function declareTable(
  params: AutoMovieArchetypeTable.IParams,
  form: Readonly<AutoMovieArchetypeTable.IForm>,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeTable.Affordance, Dimension> {
  const { id = "table", location } = params;
  const colors = { ...TABLE_COLORS, ...params.colors };
  const length = quantity<Dimension>("length");
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const support: ISupport = declareSupport(form.support, colors);
  return {
    type: "model",
    ...(location === undefined ? {} : { location }),
    id,
    name: form.name,
    draw,
    parts: [
      {
        id: "top",
        shape: {
          type: "box",
          width: length,
          height: quantity<Dimension>("top"),
          depth,
        },
        color: colors.top,
        roughness: 0.8,
      },
      ...support.parts.map((part) => ({ roughness: 0.8, ...part })),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "top", align: { y: "max" } },
      },
      ...support.connections,
    ],
    relations: support.relations,
    sites: touching([
      {
        id: "top",
        at: { part: "top", align: { y: "max" } },
        width: length,
        depth,
      },
      {
        id: "stack",
        outline: "face",
        at: { part: "top", align: { y: "max" } },
      },
      {
        id: "face",
        at: { part: "top", align: { y: "max", z: "max" } },
        length,
      },
      {
        id: "back",
        at: {
          part: "top",
          align: { y: "max", z: "min" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        length,
      },
      {
        id: "left",
        at: {
          part: "top",
          align: { x: "max", y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        length: depth,
      },
      {
        id: "right",
        at: {
          part: "top",
          align: { x: "min", y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        length: depth,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "wood",
    },
  };
}

/** Four legs, two hollow pedestals or a hollow base from the floor to the top. */
function declareSupport(
  support: AutoMovieArchetypeTable.IForm["support"],
  colors: Readonly<Record<AutoMovieArchetypeTable.Colored, string>>,
): ISupport {
  const under: Value = difference(
    quantity<Dimension>("height"),
    quantity<Dimension>("top"),
  );
  switch (support) {
    case "legs":
      return {
        parts: LEGS.map((leg): Part => {
          // Each leg drops from under the top's corner to the floor.
          const corner = {
            part: "top",
            align: { x: leg.x, y: "min", z: leg.z },
            offset: {
              x: scaled(leg.dx, quantity<Dimension>("legInset")),
              z: scaled(leg.dz, quantity<Dimension>("legInset")),
            },
          } as const;
          return {
            id: leg.id,
            shape: {
              type: "strut",
              radius: scaled(0.5, quantity<Dimension>("leg")),
              from: {
                part: null,
                cast: {
                  from: corner,
                  toward: { x: 0, y: -1, z: 0 },
                  stop: { plane: { part: null } },
                },
              },
              to: corner,
            },
            color: colors.legs,
          };
        }),
        connections: [],
        relations: [
          { type: "on", things: LEGS.map(({ id }) => id), of: "top" },
          {
            type: "apart",
            things: LEGS.map(({ id }) => id),
            from: LEGS.map(({ id }) => id),
          },
        ],
      };
    case "pedestals":
      return {
        parts: PEDESTALS.map(
          (pedestal): Part => ({
            id: pedestal.id,
            shape: {
              type: "box",
              width: quantity<Dimension>("pedestalWidth"),
              height: under,
              depth: quantity<Dimension>("pedestalDepth"),
            },
            hollow: quantity<Dimension>("panel"),
            color: colors.pedestals,
          }),
        ),
        connections: PEDESTALS.map(
          (
            pedestal,
          ): IAutoMovieModelDeclaration.INode<
            IAutoMovieModelConnection,
            Dimension
          > => ({
            parent: {
              part: "top",
              align: { x: pedestal.x, y: "min" },
              offset: {
                x: scaled(pedestal.dx, quantity<Dimension>("pedestalInset")),
              },
            },
            child: { part: pedestal.id, align: { x: pedestal.x, y: "max" } },
          }),
        ),
        relations: [
          {
            type: "apart",
            things: ["pedestal-left"],
            from: ["pedestal-right"],
          },
        ],
      };
    case "base":
      return {
        parts: [
          {
            id: "base",
            shape: {
              type: "box",
              width: quantity<Dimension>("length"),
              height: under,
              depth: difference(
                quantity<Dimension>("depth"),
                quantity<Dimension>("knee"),
              ),
            },
            hollow: quantity<Dimension>("panel"),
            color: colors.base,
          },
        ],
        connections: [
          {
            parent: { part: "top", align: { y: "min", z: "min" } },
            child: { part: "base", align: { y: "max", z: "min" } },
          },
        ],
        relations: [],
      };
  }
}
