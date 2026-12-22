import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { difference } from "../household-geometry/difference";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { sum } from "../household-geometry/sum";
import { MAKEUP_ITEM_UNITS } from "./MAKEUP_ITEM_UNITS";

type Dimension = AutoMovieArchetypeMakeupItem.Dimension;
type Affordance = AutoMovieArchetypeMakeupItem.Affordance;

/** A mascara tube standing with its wand screwed in, the wand drawing out. */
export function createMascaraWand(
  params: AutoMovieArchetypeMakeupItem.IMascaraParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const tubeLength = quantity<Dimension>("tubeLength");
  const tubeRadius = scaled(0.5, quantity<Dimension>("tubeDiameter"));
  const wall = quantity<Dimension>("wallThickness");
  const capLength = quantity<Dimension>("capLength");
  const capDiameter = quantity<Dimension>("capDiameter");
  const capRadius = scaled(0.5, capDiameter);
  const stemLength = quantity<Dimension>("stemLength");
  const brushLength = quantity<Dimension>("brushLength");
  const brushRadius = scaled(0.5, quantity<Dimension>("brushDiameter"));
  const stemRadius = scaled(0.5, quantity<Dimension>("stemDiameter"));
  const rodFoot = difference<Dimension>(tubeLength, stemLength);
  const brushFoot = difference<Dimension>(rodFoot, brushLength);
  return {
    type: "model",
    location,
    id: id ?? "makeupItem",
    name: "mascara",
    draw: {
      family: "makeupItem",
      units: MAKEUP_ITEM_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "mascaraWand",
          options: {
            compactMirror: {},
            makeupBrush: {},
            mascaraWand: {
              limits: authoredLimits(MAKEUP_ITEM_UNITS, {
                tubeLength: "The tube has a positive length.",
                tubeDiameter: "The tube is a positive diameter.",
                wallThickness: "The tube and cap walls have a thickness.",
                capLength: "The cap has a positive length.",
                capDiameter: "The cap is a positive diameter.",
                stemLength: "The rod has a positive length.",
                stemDiameter: "The rod is a positive diameter.",
                brushLength: "The brush has a positive length.",
                brushDiameter: "The brush is a positive diameter.",
                mass: "The mascara has a positive mass.",
              }),
            },
          },
        },
      },
      constraints: [
        {
          terms: {
            tubeLength: 1,
            stemLength: -1,
            brushLength: -1,
            wallThickness: -1,
          },
          minimum: 0,
          reason: "The rod and brush fit inside the shut tube.",
        },
        {
          terms: {
            tubeDiameter: 1,
            brushDiameter: -1,
            wallThickness: -2,
          },
          minimum: 0,
          reason: "The brush passes through the tube.",
        },
        {
          terms: { capDiameter: 1, stemDiameter: -1 },
          minimum: 0,
          reason: "The rod is set inside the cap.",
        },
      ],
    },
    parts: [
      {
        id: "tubeBottom",
        shape: { type: "cylinder", radius: tubeRadius, height: wall },
        color: "#1d1b22",
        surface: "plastic",
      },
      {
        id: "tube",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: tubeRadius, inner: difference(tubeRadius, wall) },
            {
              y: difference(tubeLength, wall),
              outer: tubeRadius,
              inner: difference(tubeRadius, wall),
            },
          ],
        },
        color: "#1d1b22",
        surface: "plastic",
      },
      {
        id: "cap",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: capRadius },
            { y: difference(capLength, wall), outer: capRadius },
            { y: capLength, outer: scaled(0.8, capRadius) },
          ],
        },
        color: "#8a2f52",
        surface: "plastic",
      },
      {
        id: "stem",
        shape: {
          type: "strut",
          radius: stemRadius,
          from: { part: null, offset: { y: rodFoot } },
          to: { part: null, offset: { y: sum(tubeLength, wall) } },
        },
        color: "#c9c9cc",
        surface: "plastic",
      },
      {
        id: "brush",
        shape: {
          type: "tube",
          segments: 16,
          stations: [
            { y: 0, outer: scaled(0.4, brushRadius) },
            { y: scaled(0.5, brushLength), outer: brushRadius },
            { y: brushLength, outer: stemRadius },
          ],
        },
        color: "#111013",
        surface: "fabric",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "tubeBottom", align: { y: "min" } } },
      {
        parent: { part: "tubeBottom", align: { y: "max" } },
        child: { part: "tube", align: { y: "min" } },
      },
      {
        parent: { part: "tube", align: { y: "max" } },
        child: { part: "cap", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: brushFoot } },
        child: { part: "brush", align: { y: "min" } },
      },
    ],
    stands: true,
    joints: [
      {
        id: "wand",
        kind: "slider",
        at: {
          part: null,
          offset: { y: tubeLength },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: sum<Dimension>(stemLength, brushLength),
        carries: ["cap", "stem", "brush"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "tubeBody",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "tube",
          align: { y: "center" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: scaled(2, tubeRadius),
        length: tubeLength,
      },
      {
        id: "capGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "cap",
          align: { y: "center" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: capDiameter,
        length: capLength,
      },
      {
        id: "wandTip",
        kind: "surface",
        direction: "along",
        at: {
          part: "brush",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "plastic",
      rests: "plastic",
    },
  };
}
