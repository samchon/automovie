import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeRopeStanchions } from "../../models/architecture/structure/AutoMovieArchetypeRopeStanchions";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { cordOf } from "../yielding-parts/cordOf";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";
import { saggingRope } from "./saggingRope";
import type { ObstacleDimension } from "./ObstacleDimension";

/**
 * Two posts on round bases and a rope between their shafts, its ends level with
 * their tops. The rope is straight unless its author states how far it hangs
 * down.
 *
 * With its author's matter the rope is a limp cord made fast to both posts.
 * Without it, it keeps this shape.
 */
export function declareRopeStanchions(
  params: AutoMovieArchetypeRopeStanchions.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRopeStanchions.Affordance,
  Dimension
> {
  const colors = { ...FIXTURE_COLORS.ropeStanchions, ...params.colors };
  const length = quantity<Dimension>("length");
  const height = quantity<Dimension>("height");
  const post = quantity<Dimension>("post");
  const base = quantity<Dimension>("base");
  const ropeDiameter = quantity<Dimension>("ropeDiameter");
  const plate = quantity<Dimension>("plate");
  const run = difference(length, post);
  const sides = [
    { id: "leftPost", end: "leftEnd", inner: "min", x: scaled(0.5, length) },
    { id: "rightPost", end: "rightEnd", inner: "max", x: scaled(-0.5, length) },
  ] as const;
  const hang = scaled(-0.5, ropeDiameter);
  const slack = params.sag !== undefined;
  const sag = quantity<Dimension>("sag");
  return {
    type: "model",
    rig: { symmetries: sidesAlike([["leftPost", "rightPost"], ["leftEnd", "rightEnd"]]) },
    location: params.location,
    id: params.id ?? "ropeAndPosts",
    name: "rope and posts",
    draw,
    relations: [
      ...sides.map(({ id }) => ({
        type: "on" as const,
        things: [`${id}-post`],
        of: `${id}-base`,
      })),
      { type: "apart", things: ["leftPost-base"], from: ["rightPost-base"] },
      {
        type: "apart",
        things: ["rope"],
        from: sides.map(({ id }) => `${id}-base`),
      },
    ],
    parts: [
      ...sides.flatMap(
        ({
          id: side,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        >[] => [
          {
            id: `${side}-base`,
            color: colors.base,
            shape: {
              type: "cylinder",
              radius: scaled(0.5, base),
              height: plate,
            },
          },
          {
            id: `${side}-post`,
            color: colors.post,
            shape: {
              type: "cylinder",
              radius: scaled(0.5, post),
              height: difference(height, plate),
            },
          },
        ],
      ),
      {
        id: "rope",
        color: colors.rope,
        surface: "fabric",
        ...cordOf(params.matter, sides.map(({ end }) => end)),
        shape: slack
          ? {
              type: "path",
              radius: scaled(0.5, ropeDiameter),
              round: true,
              // Measured from its lowest place, which stands in the middle.
              points: saggingRope(run, sag),
            }
          : {
              type: "strut",
              radius: scaled(0.5, ropeDiameter),
              from: {
                part: "rightPost-post",
                align: { x: "max", y: "max" },
                offset: { y: hang },
              },
              to: {
                part: "leftPost-post",
                align: { x: "min", y: "max" },
                offset: { y: hang },
              },
            },
      },
    ],
    // The round ends of a hanging rope lie in the posts.
    fits: slack
      ? [{ parts: [...sides.map(({ id: side }) => `${side}-post`), "rope"], depth: scaled(0.5, ropeDiameter) }]
      : [],
    connections: [
      ...sides.flatMap(
        ({
          id: side,
          x,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelConnection,
          Dimension
        >[] => [
          {
            parent: { part: null, offset: { x } },
            child: { part: `${side}-base`, align: { y: "min", z: "min" } },
          },
          {
            parent: { part: `${side}-base`, align: { y: "max" } },
            child: { part: `${side}-post`, align: { y: "min" } },
          },
        ],
      ),
      ...(slack
        ? [
            {
              parent: {
                part: null,
                offset: {
                  y: difference(sum(height, hang), sag),
                  z: scaled(0.5, base),
                },
              },
              child: { part: "rope" },
            },
          ]
        : []),
    ],
    sites: touching([
      ...sides.map(
        ({
          id: side,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<AutoMovieArchetypeRopeStanchions.Affordance>,
          Dimension
        > => ({
          id: side,
          symmetry: "round",
          at: {
            part: `${side}-base`,
            align: { y: "min" },
            offset: { y: scaled(0.5, height) },
            facing: {
              out: { x: 0, y: 0, z: 1 },
              along: { x: 0, y: 1, z: 0 },
            },
          },
          aperture: post,
          length: height,
        }),
      ),
      ...sides.map(
        ({
          id: side,
          end,
          inner,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<AutoMovieArchetypeRopeStanchions.Affordance>,
          Dimension
        > => ({
          id: end,
          at: {
            part: `${side}-post`,
            align: { x: inner, y: "max" },
            offset: { y: hang },
          },
        }),
      ),
      {
        id: "rope",
        symmetry: "round",
        at: {
          part: "rope",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        aperture: ropeDiameter,
        length: slack ? scaled(LEVEL, run) : run,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}

type Dimension = ObstacleDimension;

/** The nearly level middle of a hanging rope that a hand takes, as a share of its run. */
const LEVEL: IAutoMovieModelDeclaration.IArithmetic<never> = { operator: "/", left: 1, right: 9 };
