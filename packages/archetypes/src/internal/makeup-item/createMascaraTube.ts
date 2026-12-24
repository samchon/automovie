import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { touching } from "../contact-surfaces/touching";
import { MAKEUP_ITEM_UNITS } from "./MAKEUP_ITEM_UNITS";

type Dimension = AutoMovieArchetypeMakeupItem.Dimension;
type Affordance = AutoMovieArchetypeMakeupItem.Affordance;

const COLOR: string = "#1d1b22";

/**
 * An open mascara tube standing on its foot, its hollow neck without the wand.
 *
 * @todo Waits for a stuff of the engine that passes from one thing to another.
 *   Then the tube holds mascara that the wand's brush takes up.
 */
export function createMascaraTube(
  params: AutoMovieArchetypeMakeupItem.IMascaraTubeParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const tubeLength = quantity<Dimension>("tubeLength");
  const tubeDiameter = quantity<Dimension>("tubeDiameter");
  const tubeRadius = scaled(0.5, tubeDiameter);
  const wall = quantity<Dimension>("wallThickness");
  const edge = scaled(0.5, wall);
  const capRadius = scaled(0.5, quantity<Dimension>("capDiameter"));
  const neckRadius = difference<Dimension>(capRadius, wall);
  const mouthRadius = difference<Dimension>(capRadius, scaled(2, wall));
  const neckHeight = quantity<Dimension>("neckLength");
  return {
    type: "model",
    location,
    id: id ?? "makeupItem",
    name: "mascara tube",
    draw: {
      family: "makeupItem",
      units: MAKEUP_ITEM_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "mascaraTube",
          options: {
            compactMirror: {},
            makeupBrush: {},
            mascaraTube: {
              limits: {
                ...authoredLimits(MAKEUP_ITEM_UNITS, {
                  tubeLength: "The tube has a positive length.",
                  tubeDiameter: "The tube is a positive diameter.",
                  wallThickness: "The tube and cap walls have a thickness.",
                  capLength: "The neck reaches into a cap of positive length.",
                  capDiameter: "The neck fits a cap of positive diameter.",
                  mass: "The tube has a positive mass.",
                }),
                ...statedLimits<Dimension>(fixed, MAKEUP_ITEM_UNITS, {
                  neckLength: "The neck stands out of the shoulder.",
                }),
              },
              laws: openLaws<Dimension>(fixed, {
                neckLength: scaled(0.4, quantity<Dimension>("capLength")),
              }),
            },
            mascaraWand: {},
          },
        },
      },
      // Every row orders the diameters or lengths of tube, cap and neck.
      constraints: [
        {
          terms: { capLength: 0.9, neckLength: -1 },
          minimum: 0,
          reason: "The neck ends inside the cap.",
        },
        {
          terms: { tubeLength: 1, wallThickness: -3 },
          minimum: 0,
          reason: "The tube is hollow between its bottom and its shoulder.",
        },
        {
          terms: { tubeDiameter: 1, capDiameter: -1 },
          minimum: 0,
          reason: "The cap stands on the tube's shoulder.",
        },
        {
          terms: { capDiameter: 1, wallThickness: -4 },
          minimum: 0,
          reason: "The neck is open inside its wall and the cap's.",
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
        color: COLOR,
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
        color: COLOR,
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
        color: COLOR,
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
        color: COLOR,
        surface: "plastic",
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
    ],
    sites: touching([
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
      },
      {
        id: "wandSeat",
        kind: "socket",
        at: { part: "shoulder", align: { y: "max" } },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "plastic",
      rests: "plastic",
    },
  };
}
