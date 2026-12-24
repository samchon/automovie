import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";

/**
 * The sides of a throwing circle's marking: a regular polygon this fine is
 * narrower across its flats than across its corners by `1 - cos(π / 64)`,
 * 0.12 % of the diameter, under 3 mm for the discus's 2.5 m.
 */
const THROWING_CIRCLE_SIDES: number = 64;

type Dimension = AutoMovieArchetypeThrowingCircle.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dimension>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Declaration = IAutoMovieModelDeclaration<
  AutoMovieArchetypeThrowingCircle.Affordance,
  Dimension
>;

const WHITE: string = "#f4f4f0";

/** Straight edges of the stop board's arc and of the javelin's. */
const ARC_SIDES: number = 24;

/** The left is the thrower's, who faces along +Z. */
const SIDES = [
  { name: "left", side: 1, inner: "min" },
  { name: "right", side: -1, inner: "max" },
] as const;

/**
 * A circle in its rim about the origin, or a runway that ends at the origin, with the
 * lines that lead into the landing sector.
 */
export function declareThrowingCircle(
  draw: IAutoMovieModelDraw<Dimension>,
  params: Pick<AutoMovieArchetypeThrowingCircle.IParams, "id" | "location"> & {
    readonly name: string;
    readonly runway: boolean;
    readonly stopBoard: boolean;
  },
): Declaration {
  const body =
    params.runway ? declareRunway() : declareRing(params.stopBoard);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "throwingCircle",
    name: params.name,
    draw,
    ...body,
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "stone",
    },
  };
}

/** A box that lies on the floor. */
function strip(
  id: string,
  width: Bind<number>,
  height: Bind<number>,
  depth: Bind<number>,
): Node<IAutoMovieModelElement> {
  return {
    id,
    color: WHITE,
    shape: { type: "box", width, height, depth },
  };
}

/**
 * The two lines of the landing sector, whose inner edges point away from a
 * centre this far along the throw.
 */
function sectorLines(
  centre: Bind<number>,
  near: Bind<number>,
): Pick<Declaration, "parts" | "connections"> {
  return {
    parts: SIDES.map(({ name }) =>
      strip(
        `${name}SectorLine`,
        quantity<Dimension>("line"),
        quantity<Dimension>("tape"),
        quantity<Dimension>("sectorLength"),
      ),
    ),
    connections: SIDES.map(
      ({ name, side, inner }): Node<IAutoMovieModelConnection> => ({
        parent: {
          part: null,
          offset: { z: centre },
          turn: { y: scaled(side, quantity<Dimension>("halfSector")) },
          reach: { z: near },
        },
        child: {
          part: `${name}SectorLine`,
          align: { x: inner, y: "min", z: "min" },
        },
      }),
    ),
  };
}

/** The circle, with or without a stop board across its front. */
function declareRing(
  stop: boolean,
): Pick<Declaration, "parts" | "connections" | "relations" | "sites"> {
  const diameter = quantity<Dimension>("diameter");
  const radius = scaled(0.5, diameter);
  const lineHeight = quantity<Dimension>("lineHeight");
  const rim = quantity<Dimension>("rim");
  const line = quantity<Dimension>("line");
  const edge = sum(lineHeight, quantity<Dimension>("sunk"));
  const stopWidth = quantity<Dimension>("stopWidth");
  const stopHeight = quantity<Dimension>("stopHeight");
  const stopEnd = quantity<Dimension>("stopEnd");
  const stopChord = quantity<Dimension>("stopChord");
  const rise = difference(sum(lineHeight, stopHeight), edge);
  const sector = sectorLines(0, quantity<Dimension>("sectorNear"));
  return {
    parts: [
      {
        id: "circle",
        color: "#9a9ea3",
        shape: {
          type: "tube",
          segments: THROWING_CIRCLE_SIDES,
          stations: [
            { y: 0, outer: radius },
            { y: lineHeight, outer: radius },
          ],
        },
      },
      {
        id: "rim",
        color: WHITE,
        surface: "steel",
        shape: {
          type: "tube",
          segments: THROWING_CIRCLE_SIDES,
          stations: [
            { y: 0, outer: sum(radius, rim), inner: radius },
            { y: edge, outer: sum(radius, rim), inner: radius },
          ],
        },
      },
      // The lines run on from the rim's top, their rear edges through its centre.
      ...SIDES.map(({ name }) =>
        strip(
          `${name}Line`,
          sum(rim, quantity<Dimension>("lineLength")),
          edge,
          line,
        ),
      ),
      ...sector.parts,
      ...(stop
        ? ([
            {
              // Seen from above: the circle's arc behind and a straight front.
              id: "stopBoard",
              color: WHITE,
              surface: "wood",
              shape: {
                type: "extrusion",
                outer: [
                  { x: scaled(-0.5, stopChord), y: sum(radius, stopWidth) },
                  {
                    center: { x: 0, y: 0 },
                    radii: { x: radius, y: radius },
                    from: difference(180, stopEnd),
                    to: stopEnd,
                    segments: ARC_SIDES,
                  },
                  { x: scaled(0.5, stopChord), y: sum(radius, stopWidth) },
                ],
                depth: rise,
              },
            },
            {
              // It carries the board on the ground outside the rim.
              id: "stopFoot",
              color: WHITE,
              surface: "wood",
              shape: {
                type: "box",
                width: stopChord,
                height: edge,
                depth: difference(stopWidth, rim),
              },
            },
          ] satisfies Node<IAutoMovieModelElement>[])
        : []),
    ],
    connections: [
      { parent: { part: null }, child: { part: "circle" } },
      { parent: { part: null }, child: { part: "rim" } },
      ...SIDES.map(
        ({ name, side, inner }): Node<IAutoMovieModelConnection> => ({
          parent: { part: null, offset: { x: scaled(side, radius) } },
          child: { part: `${name}Line`, align: { x: inner, y: "min", z: "min" } },
        }),
      ),
      ...sector.connections!,
      ...(stop
        ? ([
            {
              parent: {
                part: null,
                offset: { y: sum(edge, scaled(0.5, rise)) },
                turn: { x: 90 },
              },
              child: { part: "stopBoard" },
            },
            {
              parent: { part: null, offset: { z: sum(radius, stopWidth) } },
              child: { part: "stopFoot", align: { y: "min", z: "max" } },
            },
          ] satisfies Node<IAutoMovieModelConnection>[])
        : []),
    ],
    // The sector opens beyond everything that stands round the circle.
    relations: [
      {
        type: "apart",
        things: SIDES.map(({ name }) => `${name}SectorLine`),
        from: ["rim", ...(stop ? ["stopBoard", "stopFoot"] : [])],
      },
    ],
    sites: touching([
      {
        id: "circle",
        at: { part: "circle", align: { y: "max" } },
        width: diameter,
        depth: diameter,
      },
    ]),
  };
}

/** The runway between its lines, up to the arc that the throw is made behind. */
function declareRunway(): Pick<Declaration, "parts" | "connections" | "sites"> {
  const width = quantity<Dimension>("width");
  const half = scaled(0.5, width);
  const back = scaled(-1, quantity<Dimension>("length"));
  const radius = quantity<Dimension>("radius");
  const centre = scaled(-1, radius);
  const arcWidth = quantity<Dimension>("arcWidth");
  const arcEnd = quantity<Dimension>("arcEnd");
  const lineHeight = quantity<Dimension>("lineHeight");
  const line = quantity<Dimension>("line");
  /** Where the arc meets the lines beside the runway. */
  const corner = difference(quantity<Dimension>("arcReach"), radius);
  const sector = sectorLines(centre, sum(radius, arcWidth));
  return {
    parts: [
      {
        // Seen from above, up to the arc's rear edge.
        id: "runway",
        color: "#b5553a",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, half), y: back },
            { x: half, y: back },
            {
              center: { x: 0, y: centre },
              radii: { x: radius, y: radius },
              from: arcEnd,
              to: difference(180, arcEnd),
              segments: ARC_SIDES,
            },
          ],
          depth: lineHeight,
        },
      },
      {
        id: "arc",
        color: WHITE,
        shape: {
          type: "tube",
          segments: ARC_SIDES,
          arc: { from: arcEnd, to: difference(180, arcEnd) },
          stations: [
            { y: 0, outer: sum(radius, arcWidth), inner: radius },
            { y: lineHeight, outer: sum(radius, arcWidth), inner: radius },
          ],
        },
      },
      ...SIDES.flatMap(({ name }) => [
        strip(`${name}EdgeLine`, line, lineHeight, difference(corner, back)),
        // It runs outward from the arc's end, square to the runway's line.
        strip(
          `${name}EndLine`,
          quantity<Dimension>("lineLength"),
          lineHeight,
          arcWidth,
        ),
      ]),
      ...sector.parts,
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: scaled(0.5, lineHeight) },
          turn: { x: 90 },
        },
        child: { part: "runway" },
      },
      {
        parent: { part: null, offset: { z: centre } },
        child: { part: "arc" },
      },
      ...SIDES.flatMap(
        ({ name, side, inner }): Node<IAutoMovieModelConnection>[] => [
          {
            parent: { part: null, offset: { x: scaled(side, half), z: corner } },
            child: {
              part: `${name}EdgeLine`,
              align: { x: inner, y: "min", z: "max" },
            },
          },
          {
            parent: { part: null, offset: { x: scaled(side, half), z: corner } },
            child: {
              part: `${name}EndLine`,
              align: { x: inner, y: "min", z: "min" },
            },
          },
        ],
      ),
      ...sector.connections!,
    ],
    sites: touching([
      {
        id: "arc",
        at: { part: null, offset: { y: lineHeight } },
        width,
        depth: radius,
      },
    ]),
  };
}
