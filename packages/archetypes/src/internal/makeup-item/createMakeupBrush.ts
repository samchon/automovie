import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { MAKEUP_ITEM_UNITS } from "./MAKEUP_ITEM_UNITS";

type Dimension = AutoMovieArchetypeMakeupItem.Dimension;
type Affordance = AutoMovieArchetypeMakeupItem.Affordance;

/** A makeup brush lying along `+Z`: handle, ferrule and a dome of bristles. */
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
    parts: [
      {
        id: "handle",
        shape: {
          type: "tube",
          segments: 24,
          stations: [
            { y: 0, outer: scaled(0.7, handleRadius) },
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
            { y: scaled(0.6, bristleLength), outer: bristleRadius },
            { y: bristleLength, outer: scaled(0.3, bristleRadius) },
          ],
        },
        color: "#6b4a3a",
        surface: "fabric",
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: bristleRadius },
          turn: { x: 90 },
        },
        child: { part: "handle", align: { y: "min" } },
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
