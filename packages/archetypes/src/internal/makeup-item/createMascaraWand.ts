import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { MAKEUP_ITEM_UNITS } from "./MAKEUP_ITEM_UNITS";

type Dimension = AutoMovieArchetypeMakeupItem.Dimension;
type Affordance = AutoMovieArchetypeMakeupItem.Affordance;

const TUBE: string = "#1d1b22";
const CAP: string = "#8a2f52";

/**
 * A mascara tube standing with its wand screwed in. The cap's skirt closes over
 * the tube's hollow neck, and the wand draws out until its brush is clear.
 */
export function createMascaraWand(
  params: AutoMovieArchetypeMakeupItem.IMascaraParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const tubeLength = quantity<Dimension>("tubeLength");
  const tubeDiameter = quantity<Dimension>("tubeDiameter");
  const tubeRadius = scaled(0.5, tubeDiameter);
  const wall = quantity<Dimension>("wallThickness");
  const edge = scaled(0.5, wall);
  const capLength = quantity<Dimension>("capLength");
  const capDiameter = quantity<Dimension>("capDiameter");
  const capRadius = scaled(0.5, capDiameter);
  const neckRadius = difference<Dimension>(capRadius, wall);
  const mouthRadius = difference<Dimension>(capRadius, scaled(2, wall));
  const neckHeight = scaled(0.4, capLength);
  const skirtHeight = scaled(0.45, capLength);
  const crownHeight = scaled(0.55, capLength);
  const stemLength = quantity<Dimension>("stemLength");
  const brushLength = quantity<Dimension>("brushLength");
  const brushRadius = scaled(0.5, quantity<Dimension>("brushDiameter"));
  const stemRadius = scaled(0.5, quantity<Dimension>("stemDiameter"));
  const rodFoot = difference<Dimension>(tubeLength, stemLength);
  const brushFoot = difference<Dimension>(rodFoot, brushLength);
  const capMiddle = sum<Dimension>(tubeLength, scaled(0.5, capLength));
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
          terms: { tubeDiameter: 1, capDiameter: -1 },
          minimum: 0,
          reason: "The cap stands on the tube's shoulder.",
        },
        {
          terms: { capDiameter: 1, brushDiameter: -1, wallThickness: -4 },
          minimum: 0,
          reason: "The brush passes through the neck.",
        },
        {
          terms: { brushDiameter: 1, stemDiameter: -1 },
          minimum: 0,
          reason: "The brush is wider than its rod.",
        },
      ],
    },
    parts: [
      {
        id: "tubeBottom",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: difference(tubeRadius, edge) },
            { y: edge, outer: tubeRadius },
            { y: wall, outer: tubeRadius },
          ],
        },
        color: TUBE,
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
              y: difference(tubeLength, scaled(2, wall)),
              outer: tubeRadius,
              inner: difference(tubeRadius, wall),
            },
          ],
        },
        color: TUBE,
        surface: "plastic",
      },
      {
        id: "shoulder",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: tubeRadius, inner: mouthRadius },
            { y: edge, outer: tubeRadius, inner: mouthRadius },
            { y: wall, outer: difference(tubeRadius, edge), inner: mouthRadius },
          ],
        },
        color: TUBE,
        surface: "plastic",
      },
      {
        id: "neck",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: neckRadius, inner: mouthRadius },
            { y: neckHeight, outer: neckRadius, inner: mouthRadius },
          ],
        },
        color: TUBE,
        surface: "plastic",
      },
      {
        id: "capSkirt",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: capRadius, inner: neckRadius },
            { y: skirtHeight, outer: capRadius, inner: neckRadius },
          ],
        },
        color: CAP,
        surface: "plastic",
      },
      {
        id: "cap",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: capRadius },
            { y: scaled(0.45, capLength), outer: capRadius },
            { y: crownHeight, outer: scaled(0.8, capRadius) },
          ],
        },
        color: CAP,
        surface: "plastic",
      },
      {
        id: "stem",
        shape: {
          type: "strut",
          radius: stemRadius,
          from: { part: null, offset: { y: rodFoot } },
          to: { part: null, offset: { y: capMiddle } },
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
        child: { part: "shoulder", align: { y: "min" } },
      },
      {
        parent: { part: "shoulder", align: { y: "max" } },
        child: { part: "neck", align: { y: "min" } },
      },
      {
        parent: { part: "shoulder", align: { y: "max" } },
        child: { part: "capSkirt", align: { y: "min" } },
      },
      {
        parent: { part: "capSkirt", align: { y: "max" } },
        child: { part: "cap", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: brushFoot } },
        child: { part: "brush", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "wand",
        kind: "slider",
        at: {
          part: null,
          offset: { y: tubeLength },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        // Out of the tube and past the top of its neck.
        travel: sum<Dimension>(sum(stemLength, brushLength), neckHeight),
        carries: ["cap", "capSkirt", "stem", "brush"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "tubeBody",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: scaled(0.5, tubeLength) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: tubeDiameter,
        length: tubeLength,
        rides: null,
      },
      {
        id: "capGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: capMiddle },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: capDiameter,
        length: capLength,
        rides: "wand",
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
