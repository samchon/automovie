import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeLaceUpShoe } from "../../models/props/equipment/AutoMovieArchetypeLaceUpShoe";
import { authoredLimit } from "../authored-measures/authoredLimit";

type Dimension = AutoMovieArchetypeLaceUpShoe.Dimension;
type BoundVector3 = IAutoMovieModelDeclaration.IBind<
  IAutoMovieVector3,
  Dimension
>;

/**
 * A practice shoe with three open steel eyelets on each side of its tongue, the
 * toe toward `+Z`.
 *
 * Its measures are those of a sole 0.29 m long and 0.115 m wide. Its footprint
 * stretches them along X and Z, while heights and the eyelets keep their size.
 */
export function createLaceUpShoeArchetype(
  params: AutoMovieArchetypeLaceUpShoe.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLaceUpShoe.Affordance,
  Dimension
> {
  const at = (x: number, y: number, z: number): BoundVector3 => ({
    x:
      x === 0
        ? 0
        : { operator: "*", left: x / 0.115, right: { dimension: "width" } },
    y,
    z:
      z === 0
        ? 0
        : { operator: "*", left: z / 0.29, right: { dimension: "length" } },
  });
  const boxes = [
    {
      id: "heel-counter",
      size: at(0.085, 0.048, 0.012),
      centre: at(0, 0.038, -0.126),
      color: UPPER,
    },
    {
      id: "tongue",
      size: at(0.036, 0.007, 0.077),
      centre: at(0, 0.0635, -0.0065),
      color: "#58738e",
    },
    ...SIDES.flatMap(({ side, sign }) => [
      {
        id: `${side}-quarter`,
        size: at(0.014, 0.046, 0.156),
        centre: at(sign * 0.045, 0.037, -0.045),
        color: UPPER,
      },
      {
        id: `${side}-lace-rail`,
        size: at(0.01, 0.012, 0.062),
        centre: at(sign * 0.045, 0.064, -0.0075),
        color: UPPER,
      },
    ]),
  ];
  const eyelets = SIDES.flatMap(({ side, sign, outer }) =>
    [-0.024, -0.0075, 0.009].map((z, row) => ({
      id: `${side}-eyelet-${row + 1}`,
      centre: at(sign * 0.025, 0.07, z),
      end: at(sign * 0.045, 0.07, z),
      sign,
      outer,
    })),
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "laceUpShoe",
    name: "lace-up practice shoe",
    draw: {
      family: "laceUpShoe",
      units: { width: "m", length: "m", mass: "kg" },
      seed,
      fixed: params,
      limits: {
        length: authoredLimit(
          "m",
          "Supply shoe sole footprint length in metres.",
        ),
        width: authoredLimit(
          "m",
          "Supply shoe sole footprint width in metres.",
        ),
        mass: authoredLimit("kg", "Supply the weighed shoe in kilograms."),
      },
    },
    parts: [
      {
        id: "sole",
        shape: {
          type: "convex",
          points: OUTSOLE.flatMap(({ x, z }) => [
            at(x, 0, z),
            at(x, 0.014, z),
          ]),
        },
        color: "#171d25",
        surface: "sole",
      },
      {
        id: "toe-upper",
        shape: {
          type: "convex",
          points: SIDES.flatMap(({ sign }) => [
            at(sign * 0.033, 0.014, 0.137),
            at(sign * 0.033, 0.031, 0.137),
            at(sign * 0.05, 0.014, 0.082),
            at(sign * 0.05, 0.046, 0.082),
            at(sign * 0.049, 0.014, 0.03),
            at(sign * 0.049, 0.059, 0.03),
          ]),
        },
        color: UPPER,
      },
      ...boxes.map(
        ({
          id,
          size,
          color,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id,
          shape: {
            type: "box",
            width: size.x,
            height: size.y,
            depth: size.z,
          },
          color,
        }),
      ),
      ...eyelets.flatMap(
        ({
          id,
          end,
          sign,
          outer,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        >[] => [
          {
            id: `${id}-tab`,
            shape: {
              type: "strut",
              section: { width: 0.003, depth: 0.01 },
              // The tab ends in the middle of the wire.
              from: {
                part: id,
                align: { x: outer },
                offset: { x: -sign * 1.5 * WIRE },
              },
              to: { part: null, offset: end },
            },
            color: UPPER,
          },
          {
            id,
            shape: {
              type: "torus",
              radius: BORE + WIRE,
              tube: WIRE,
              segments: 12,
              radii: "face",
              round: true,
            },
            color: "#ced8df",
            surface: "steel",
          },
        ],
      ),
    ],
    connections: [...boxes, ...eyelets].map(
      ({
        id,
        centre,
      }): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelConnection,
        Dimension
      > => ({
        parent: { part: null, offset: centre },
        child: { part: id },
      }),
    ),
    sites: SIDES.map(
      ({
        side,
        lace,
      }): IAutoMovieModelSite<AutoMovieArchetypeLaceUpShoe.Affordance> => ({
        id: lace,
        kind: "circular-aperture",
        at: { part: `${side}-eyelet-1`, offset: { y: WIRE } },
        radius: BORE,
      }),
    ),
    physics: { mass: { dimension: "mass" }, material: "composite", acoustic: "soft" },
  };
}

/** Radius of an eyelet's opening, metres. */
const BORE: number = 0.003;

/** Radius of an eyelet's wire, metres. */
const WIRE: number = 0.001;

/** The upper's colour. */
const UPPER: string = "#304b65";

/** The shoe's sides, the left at `+X`. */
const SIDES = [
  { side: "left", sign: 1, outer: "max", lace: "laceLeft" },
  { side: "right", sign: -1, outer: "min", lace: "laceRight" },
] as const;

/** The sole's outline, metres. */
const OUTSOLE: readonly Readonly<Record<"x" | "z", number>>[] = [
  { x: -0.042, z: -0.145 },
  { x: 0.042, z: -0.145 },
  { x: 0.052, z: -0.113 },
  { x: 0.0575, z: 0.071 },
  { x: 0.038, z: 0.145 },
  { x: -0.038, z: 0.145 },
  { x: -0.0575, z: 0.071 },
  { x: -0.052, z: -0.113 },
];
