import type {
  IAutoMovieModelConnection,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBeverageSingleUse } from "../../models/props/container/AutoMovieArchetypeBeverageSingleUse";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * The lid of a takeaway cup over a rim at height `rim`: a skirt that grips the
 * rim from outside, a plate with a sip hole through a raised spout toward `+Z`,
 * and a middle hole for a straw where there is one.
 */
export function declareTakeawayLid(props: {
  rim: IAutoMovieModelDeclaration.IBind<number, Dimension>;
  straw: boolean;
  build: AutoMovieArchetypeBeverageSingleUse.ILidBuild;
  color: string;
}): {
  parts: Node<IAutoMovieModelElement>[];
  connections: Node<IAutoMovieModelConnection>[];
  sites: Node<IAutoMovieModelSite<Affordance>>[];
  constraints: IAutoMovieModelConstraint<Dimension>[];
} {
  const { rim, straw, build, color } = props;
  const rimRadius = scaled(0.5, quantity<Dimension>("rimDiameter"));
  const wall = quantity<Dimension>("wallThickness");
  const lidHeight = quantity<Dimension>("lidHeight");
  const sip = quantity<Dimension>("sipDiameter");
  const sipRadius = scaled(0.5, sip);
  const lidRadius = difference<Dimension>(rimRadius, scaled(2, wall));
  const top = sum<Dimension>(rim, lidHeight);
  const spoutPlace = difference<Dimension>(lidRadius, scaled(build.spoutInset, sip));
  const circle = (y: Bind, radius: Bind, segments: number) => [
    {
      center: { x: 0, y },
      radii: { x: radius, y: radius },
      from: 0,
      to: 360,
      segments,
    },
  ];
  const skin = { color, surface: "plastic" } as const;
  return {
    parts: [
      {
        id: "lidSkirt",
        shape: {
          type: "tube",
          stations: [0, scaled(build.skirt, lidHeight)].map((y) => ({
            y,
            outer: sum(rimRadius, wall),
            inner: rimRadius,
          })),
        },
        ...skin,
      },
      {
        id: "lidWall",
        shape: {
          type: "tube",
          stations: [
            {
              y: 0,
              outer: sum(rimRadius, wall),
              inner: difference(rimRadius, wall),
            },
            {
              y: difference<Dimension>(lidHeight, wall),
              outer: lidRadius,
              inner: difference(lidRadius, scaled(2, wall)),
            },
          ],
        },
        ...skin,
      },
      {
        id: "lid",
        shape: {
          type: "extrusion",
          outer: circle(0, lidRadius, 48),
          holes: [
            circle(scaled(-1, spoutPlace), sipRadius, 16),
            ...(straw
              ? [
                  circle(
                    0,
                    scaled(
                      build.strawHole / 2,
                      quantity<Dimension>("strawDiameter"),
                    ),
                    12,
                  ),
                ]
              : []),
          ],
          depth: wall,
        },
        ...skin,
      },
      {
        id: "spout",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(build.spoutRoot, sip), inner: sipRadius },
            {
              y: scaled(build.spout, lidHeight),
              outer: scaled(build.spoutTop, sip),
              inner: sipRadius,
            },
          ],
        },
        ...skin,
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: rim } },
        child: { part: "lidSkirt", align: { y: "max" } },
      },
      {
        parent: { part: null, offset: { y: rim } },
        child: { part: "lidWall", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: top }, turn: { x: -90 } },
        child: { part: "lid", align: { z: "max" } },
      },
      {
        parent: { part: null, offset: { y: top, z: spoutPlace } },
        child: { part: "spout", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "lip",
        at: { part: "spout", align: { y: "max" } },
        width: scaled(2 * build.spoutTop, sip),
        depth: scaled(2 * build.spoutTop, sip),
      },
      {
        id: "lidRim",
        at: { part: null, offset: { y: top } },
        width: scaled(2, lidRadius),
        depth: scaled(2, lidRadius),
      },
    ],
    // The last row keeps the spout clear of the straw's hole.
    constraints: [
      {
        terms: { lidHeight: 1, wallThickness: -2 },
        minimum: 0,
        reason: "The lid's plate lies above the rim.",
      },
      {
        terms: {
          rimDiameter: 0.5,
          wallThickness: -2,
          sipDiameter: -build.spoutInset - build.spoutRoot,
        },
        minimum: 0,
        reason: "The drinking spout stands on the lid ahead of its middle.",
      },
      ...(straw
        ? [
            {
              terms: {
                rimDiameter: 0.5,
                wallThickness: -2,
                sipDiameter: -build.spoutInset - build.spoutRoot,
                strawDiameter: -build.strawHole / 2,
              },
              minimum: 0,
              reason: "The straw's hole lies clear of the spout.",
            },
          ]
        : []),
    ],
  };
}
type Dimension = AutoMovieArchetypeBeverageSingleUse.Dimension;
type Affordance = AutoMovieArchetypeBeverageSingleUse.Affordance;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
