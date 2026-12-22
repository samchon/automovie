import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { MAKEUP_ITEM_UNITS } from "./MAKEUP_ITEM_UNITS";

type Dimension = AutoMovieArchetypeMakeupItem.Dimension;
type Affordance = AutoMovieArchetypeMakeupItem.Affordance;

/**
 * A makeup brush lying along `+Z` on its butt and its bristles: handle, ferrule
 * and a dome of bristles, its axis rising toward the wider end.
 */
export function createMakeupBrush(
  params: AutoMovieArchetypeMakeupItem.IBrushParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const handleLength = quantity<Dimension>("handleLength");
  const handleDiameter = quantity<Dimension>("handleDiameter");
  const handleRadius = scaled(0.5, handleDiameter);
  const ferruleLength = quantity<Dimension>("ferruleLength");
  const ferruleRadius = scaled(0.5, quantity<Dimension>("ferruleDiameter"));
  const bristleLength = quantity<Dimension>("bristleLength");
  const bristleRadius = scaled(0.5, quantity<Dimension>("bristleDiameter"));
  const buttRadius = scaled(0.7, handleRadius);
  const belly = scaled(0.6, bristleLength);
  return {
    type: "model",
    location,
    id: id ?? "makeupItem",
    name: "makeup brush",
    draw: {
      family: "makeupItem",
      units: MAKEUP_ITEM_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "makeupBrush",
          options: {
            compactMirror: {},
            makeupBrush: {
              limits: authoredLimits(MAKEUP_ITEM_UNITS, {
                handleLength: "The handle has a positive length.",
                handleDiameter: "The handle is a positive diameter.",
                ferruleLength: "The ferrule has a positive length.",
                ferruleDiameter: "The ferrule is a positive diameter.",
                bristleLength: "The bristles have a positive length.",
                bristleDiameter: "The bristle head is a positive diameter.",
                mass: "The brush has a positive mass.",
              }),
            },
            mascaraTube: {},
            mascaraWand: {},
          },
        },
      },
      constraints: [
        {
          terms: { bristleDiameter: 1, handleDiameter: -1 },
          minimum: 0,
          reason: "The brush head is no narrower than the handle it rests with.",
        },
        {
          terms: { bristleDiameter: 1, ferruleDiameter: -1 },
          minimum: 0,
          reason: "The bristles spread from the ferrule.",
        },
      ],
    },
    stands: true,
    parts: [
      {
        id: "handle",
        shape: {
          type: "tube",
          segments: 24,
          stations: [
            { y: 0, outer: buttRadius },
            { y: scaled(0.6, handleLength), outer: handleRadius },
            { y: handleLength, outer: ferruleRadius },
          ],
        },
        color: "#1d1a19",
        surface: "wood",
      },
      {
        id: "ferrule",
        shape: {
          type: "tube",
          segments: 24,
          stations: [
            { y: 0, outer: ferruleRadius },
            { y: ferruleLength, outer: ferruleRadius },
          ],
        },
        color: "#c9a55c",
        surface: "aluminium",
      },
      {
        id: "bristles",
        shape: {
          type: "tube",
          segments: 24,
          stations: [
            { y: 0, outer: ferruleRadius },
            { y: belly, outer: bristleRadius },
            { y: bristleLength, outer: scaled(0.3, bristleRadius) },
          ],
        },
        color: "#6b4a3a",
        surface: "fabric",
      },
    ],
    connections: [
      {
        // The butt and the widest bristles lie on the table, so the axis runs
        // from the one's radius to the other's.
        parent: {
          part: null,
          offset: { y: buttRadius },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: {
              to: {
                part: null,
                offset: {
                  y: bristleRadius,
                  z: sum<Dimension>(sum(handleLength, ferruleLength), belly),
                },
              },
            },
          },
        },
        child: {
          part: "handle",
          align: { y: "min" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      {
        parent: { part: "handle", align: { y: "max" } },
        child: { part: "ferrule", align: { y: "min" } },
      },
      {
        parent: { part: "ferrule", align: { y: "max" } },
        child: { part: "bristles", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          align: { y: "center" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: handleDiameter,
        length: scaled(0.6, handleLength),
      },
      {
        id: "tip",
        kind: "surface",
        direction: "along",
        at: { part: "bristles", align: { y: "max" } },
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
      rests: "wood",
    },
  };
}
