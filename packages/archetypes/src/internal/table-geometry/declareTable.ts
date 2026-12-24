import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";

type Dimension = AutoMovieArchetypeTable.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;

/** What stands under a top: its parts and how they meet the top. */
interface ISupport {
  parts: readonly Part[];
  connections: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    Dimension
  >[];
}

const WOOD: string = "#a9825a";
const NAMES: Readonly<Record<AutoMovieArchetypeTable.Kind, string>> = {
  dining: "dining table",
  desk: "desk",
  counter: "counter",
  coffee: "coffee table",
  bar: "bar counter",
  serviceCounter: "service counter",
  workbench: "workbench",
  pupilDesk: "pupil desk",
  altar: "altar",
};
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
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeTable.Affordance, Dimension> {
  const { kind, id = "table", location } = params;
  const length = quantity<Dimension>("length");
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const support: ISupport = declareSupport(kind);
  return {
    type: "model",
    location,
    id,
    name: NAMES[kind],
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
        color: WOOD,
      },
      ...support.parts,
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "top", align: { y: "max" } },
      },
      ...support.connections,
    ],
    sites: touching([
      {
        id: "top",
        kind: "surface",
        at: { part: "top", align: { y: "max" } },
        width: length,
        depth,
      },
      {
        id: "stack",
        kind: "stack-top",
        at: { part: "top", align: { y: "max" } },
      },
      {
        id: "front",
        kind: "ledge",
        at: { part: "top", align: { y: "max", z: "max" } },
        length,
      },
      {
        id: "back",
        kind: "ledge",
        at: {
          part: "top",
          align: { y: "max", z: "min" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        length,
      },
      {
        id: "left",
        kind: "ledge",
        at: {
          part: "top",
          align: { x: "max", y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        length: depth,
      },
      {
        id: "right",
        kind: "ledge",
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
function declareSupport(kind: AutoMovieArchetypeTable.Kind): ISupport {
  const under: Value = difference(
    quantity<Dimension>("height"),
    quantity<Dimension>("top"),
  );
  switch (kind) {
    case "dining":
    case "desk":
    case "coffee":
    case "workbench":
    case "pupilDesk":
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
            color: WOOD,
          };
        }),
        connections: [],
      };
    case "altar":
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
            color: WOOD,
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
      };
    case "bar":
    case "counter":
    case "serviceCounter":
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
            color: "#d9d5cc",
          },
        ],
        connections: [
          {
            parent: { part: "top", align: { y: "min", z: "min" } },
            child: { part: "base", align: { y: "max", z: "min" } },
          },
        ],
      };
  }
}
