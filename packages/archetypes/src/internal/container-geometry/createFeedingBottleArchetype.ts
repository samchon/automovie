import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFeedingBottle } from "../../models/props/container/AutoMovieArchetypeFeedingBottle";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { contentsOf } from "../vessel-contents/contentsOf";
import { FEEDING_BOTTLE_BUILD } from "./FEEDING_BOTTLE_BUILD";
import { FEEDING_BOTTLE_UNITS } from "./FEEDING_BOTTLE_UNITS";

/** A hollow round plastic bottle, with milk in it or empty, under a hollow teat. */
export function createFeedingBottleArchetype(
  params: AutoMovieArchetypeFeedingBottle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFeedingBottle.Affordance,
  Dimension
> {
  const { location, id, build: made, milk, ...fixed } = params;
  const build = { ...FEEDING_BOTTLE_BUILD, ...made };
  const { wall, neck, teat } = build;
  const height = quantity<Dimension>("height");
  const diameter = quantity<Dimension>("diameter");
  const teatLength = quantity<Dimension>("teatLength");
  const mass = quantity<Dimension>("mass");
  const teatMass = quantity<Dimension>("teatMass");
  const barrel = difference<Dimension>(height, teatLength);
  const outer = scaled<Dimension>(0.5, diameter);
  const inner = difference<Dimension>(outer, wall);
  const teatRadius = scaled<Dimension>(
    0.5,
    quantity<Dimension>("teatDiameter"),
  );
  const mouth = scaled(neck, teatRadius);
  const rest = difference<Dimension>(mass, teatMass);
  const hollow = difference<Dimension>(barrel, 4 * wall);
  const contents =
    milk === undefined
      ? null
      : contentsOf<Dimension>({
          id: "milkRoom",
          shape: { type: "cylinder", radius: inner, height: hollow },
          color: build.milkColor,
          on: { part: "barrel", align: { y: "min" }, offset: { y: 2 * wall } },
          share: milk.level,
        });
  const span = authoredLimit<Dimension>(
    "m",
    "Measured span of the assembled bottle.",
  );
  return {
    type: "model",
    id: id ?? "feedingBottle",
    location,
    name: "a feeding bottle",
    draw: {
      family: "feedingBottle",
      units: FEEDING_BOTTLE_UNITS,
      seed,
      fixed: { ...fixed, milkMass: milk?.mass },
      limits: {
        height: span,
        diameter: span,
        teatLength: { ...span, maximum: "height", open: "both", source: "The grip needs positive barrel length." },
        teatDiameter: { ...span, maximum: "diameter", source: "The teat sits entirely on the barrel." },
        mass: { ...span, unit: "kg", source: "Loaded bottle on the scale." },
        teatMass: { ...span, maximum: "mass", open: "both", unit: "kg", source: "The teat leaves positive barrel mass." },
        ...(milk === undefined
          ? {}
          : {
              milkMass: { ...span, unit: "kg", source: "The bottle holds some milk." },
            }),
      },
      constraints: [
        {
          terms: { height: 1, teatLength: -1 },
          minimum: 4 * wall,
          reason: "A hollow lies between the barrel's bottom and its shoulder.",
        },
        {
          terms: { diameter: 0.5 },
          minimum: 2 * wall,
          reason: "A hollow lies between the barrel's walls.",
        },
        ...(milk === undefined
          ? []
          : [
              {
                terms: { mass: 1, teatMass: -1, milkMass: -1 },
                minimum: 0,
                reason: "The milk leaves positive barrel mass.",
              },
            ]),
      ],
    },
    parts: [
      {
        id: "barrel",
        shape: {
          type: "tube",
          // Flat below, dished above, and a shoulder that leaves the mouth.
          stations: [
            { y: 0, outer, inner: 0 },
            { y: wall, outer, inner: 0 },
            { y: 2 * wall, outer, inner },
            { y: difference(barrel, 2 * wall), outer, inner },
            { y: difference(barrel, wall), outer, inner: mouth },
            { y: barrel, outer, inner: mouth },
          ],
        },
        color: build.barrelColor,
        opacity: build.barrelOpacity,
        mass:
          milk === undefined
            ? rest
            : difference(rest, quantity<Dimension>("milkMass")),
      },
      ...(milk === undefined
        ? []
        : [
            // The milk weighs where it stands at rest, and its room shows it.
            {
              id: "milk",
              shape: {
                type: "cylinder" as const,
                radius: inner,
                height: scaled<Dimension>(milk.level, hollow),
              },
              opacity: 0,
              mass: quantity<Dimension>("milkMass"),
            },
          ]),
      ...(contents?.parts ?? []),
      {
        id: "teat",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: teatRadius, inner: scaled(teat.bore, teatRadius) },
            {
              y: scaled(teat.flange, teatLength),
              outer: teatRadius,
              inner: scaled(teat.bore, teatRadius),
            },
            {
              y: teatLength,
              outer: scaled(teat.tip, teatRadius),
              inner: scaled(teat.hole, teatRadius),
            },
          ],
        },
        color: build.teatColor,
        mass: teatMass,
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "barrel", align: { y: "min" } } },
      ...(milk === undefined
        ? []
        : [
            {
              parent: {
                part: "barrel",
                align: { y: "min" as const },
                offset: { y: 2 * wall },
              },
              child: { part: "milk", align: { y: "min" as const } },
            },
          ]),
      ...(contents?.connections ?? []),
      {
        parent: { part: "barrel", align: { y: "max" } },
        child: { part: "teat", align: { y: "min" } },
      },
    ],
    ...(contents === null ? {} : { outputs: contents.outputs, rig: contents.rig }),
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "barrel",
          align: { y: "center" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: diameter,
        length: barrel,
      },
      {
        id: "teat",
        at: { part: "teat", align: { y: "max" } },
      },
    ]),
    physics: { mass, material: "plastic" },
  };
}

type Dimension = AutoMovieArchetypeFeedingBottle.Dimension;
