import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelShapeTube,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWeightPlate } from "../../models/gym/AutoMovieArchetypeWeightPlate";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { WEIGHT_PLATE_UNITS } from "./WEIGHT_PLATE_UNITS";

/**
 * One loose plate standing on its rim, its axis along `Z`.
 *
 * A plate with openings is an inner ring and an outer one joined by a web above
 * the two openings and one below them.
 */
export function createWeightPlate(
  params: AutoMovieArchetypeWeightPlate.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { openings } = params;
  const diameter = quantity<Dimension>("diameter");
  const thickness = quantity<Dimension>("thickness");
  const inner = quantity<Dimension>("openingInner");
  const outer = quantity<Dimension>("openingOuter");
  const span = quantity<Dimension>("openingSpan");
  const rise = quantity<Dimension>("openingRise");
  const radius = scaled(0.5, diameter);
  const bore = scaled(0.5, quantity<Dimension>("bore"));
  const color = params.color ?? "#2c2f33";

  const wall = (
    id: string,
    from: Length,
    to: Length,
    segments: number,
    arc?: Node<IAutoMovieModelShapeTube.IArc>,
  ): Node<IAutoMovieModelElement> => ({
    id,
    color,
    shape: {
      type: "tube",
      segments,
      stations: [
        { y: scaled(-0.5, thickness), inner: from, outer: to },
        { y: scaled(0.5, thickness), inner: from, outer: to },
      ],
      ...(arc === undefined ? {} : { arc }),
    },
  });
  // A wall's angles run from +X toward the floor, so an opening that rises by
  // `openingRise` on the +X side lies at minus that angle.
  const parts: Node<IAutoMovieModelElement>[] = openings === undefined
    ? [wall("disc", bore, radius, 48)]
    : [
        wall("hub", bore, inner, 32),
        wall("rim", outer, radius, 48),
        wall("web-lower", inner, outer, 16, {
          from: sum(scaled(-1, rise), scaled(0.5, span)),
          to: sum(sum(180, rise), scaled(-0.5, span)),
        }),
        wall("web-upper", inner, outer, 16, {
          from: sum(sum(180, rise), scaled(0.5, span)),
          to: sum(sum(360, scaled(-1, rise)), scaled(-0.5, span)),
        }),
      ];

  /** On the plate's middle plane, `away` from its axis at an angle from level. */
  const spoke = (
    side: 1 | -1,
    angle: Length,
    away: Length,
  ): Node<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { y: radius },
    turn: { z: scaled(side, sum(angle, -90)) },
    reach: { y: away },
  });
  const middle = scaled(0.5, sum(outer, radius));
  const sides = [
    { side: 1, rim: "rimLeft", opening: "openingLeft" },
    { side: -1, rim: "rimRight", opening: "openingRight" },
  ] as const;
  const faces = [
    { id: "front", side: 1 },
    { id: "back", side: -1 },
  ] as const;
  const seats = [
    { id: "bore", side: -1 },
    { id: "next", side: 1 },
  ] as const;
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    // Both frames run through the plate the same way, so that a plate seated on
    // a sleeve or on another plate leaves `next` for the one after it.
    ...seats.map(({ id, side }): Node<IAutoMovieModelSite<Affordance>> => ({
      id,
      kind: "socket",
      at: {
        part: null,
        offset: { y: radius, z: scaled(0.5 * side, thickness) },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      radius: bore,
    })),
    ...faces.map(({ id, side }): Node<IAutoMovieModelSite<Affordance>> => ({
      id,
      kind: "surface",
      at: {
        part: null,
        offset: { y: radius, z: scaled(0.5 * side, thickness) },
        facing: { out: { x: 0, y: 0, z: side }, along: { x: 1, y: 0, z: 0 } },
      },
      width: diameter,
      depth: diameter,
    })),
    {
      id: "rimTop",
      kind: "handle",
      symmetry: "half",
      at: spoke(1, 90, radius),
      grip: "precision",
      aperture: thickness,
      length: radius,
    },
    ...sides.map(({ side, rim }): Node<IAutoMovieModelSite<Affordance>> => ({
      id: rim,
      kind: "handle",
      symmetry: "half",
      at: spoke(side, 0, radius),
      grip: "power",
      aperture: thickness,
      length: radius,
    })),
    ...(openings === undefined
      ? []
      : sides.map(({ side, opening }): Node<IAutoMovieModelSite<Affordance>> => ({
          id: opening,
          kind: "handle",
          symmetry: "half",
          at: spoke(side, rise, middle),
          grip: "hook",
          aperture: thickness,
          length: {
            between: [
              spoke(side, sum(rise, scaled(-0.5, span)), middle),
              spoke(side, sum(rise, scaled(0.5, span)), middle),
            ],
          },
        }))),
  ];

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "weightPlate",
    name: "weight plate",
    draw: {
      family: "weightPlate",
      units: WEIGHT_PLATE_UNITS,
      seed,
      fixed: {
        diameter: params.diameter, thickness: params.thickness, bore: params.bore, mass: params.mass,
        openingInner: openings?.inner, openingOuter: openings?.outer,
        openingSpan: openings?.span, openingRise: openings?.rise,
      },
      limits: {
        ...authoredLimits<Dimension>(WEIGHT_PLATE_UNITS, {
          diameter: "A plate has a rim.",
          thickness: "A plate has two faces.",
          mass: "The plate is weighed.",
        }),
        bore: {
          ...authoredLimit<Dimension>("m", "The sleeve passes through the plate."),
          maximum: "diameter", open: "both",
        },
        ...(openings === undefined
          ? {}
          : {
              ...authoredLimits<Dimension>(WEIGHT_PLATE_UNITS, { openingInner: "A ring is left round the bore." }),
              openingOuter: {
                ...authoredLimit<Dimension>("m", "The openings lie outside the inner ring."),
                minimum: "openingInner",
              },
              openingSpan: {
                ...authoredLimit<Dimension>("degrees", "Each opening leaves a web to the other."),
                maximum: 180, open: "both",
              },
              openingRise: {
                required: true, minimum: -90, maximum: 90, open: "both", unit: "degrees",
                source: "Angle of an opening above level.",
              },
            }),
      },
      constraints: openings === undefined
        ? []
        : [
            { terms: { bore: 0.5, openingInner: -1 }, maximum: 0, reason: "The openings leave a ring round the bore." },
            { terms: { openingOuter: 1, diameter: -0.5 }, maximum: 0, reason: "The openings leave a rim to hold." },
            { terms: { openingRise: 2, openingSpan: 1 }, maximum: 180, reason: "A web is left above the openings." },
            { terms: { openingRise: -2, openingSpan: 1 }, maximum: 180, reason: "A web is left below the openings." },
          ],
    },
    parts,
    connections: parts.map(({ id }): Node<IAutoMovieModelConnection> => ({
      parent: { part: null, offset: { y: radius }, turn: { x: 90 } },
      child: { part: id },
    })),
    sites: touching(sites),
    physics: { mass: quantity<Dimension>("mass"), material: params.material },
  };
}
type Affordance = AutoMovieArchetypeWeightPlate.Affordance;
type Dimension = AutoMovieArchetypeWeightPlate.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
