import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { contentsOf } from "../vessel-contents/contentsOf";
import { MAKEUP_ITEM_COLORS } from "./MAKEUP_ITEM_COLORS";
import { MAKEUP_ITEM_UNITS } from "./MAKEUP_ITEM_UNITS";

/**
 * An open mascara tube standing on its foot, its hollow neck without the wand.
 *
 * A stated `mascara` stands in the tube as a paste that keeps its form when the tube
 * tilts. The channel `filling` uses it up. The tube's `mass` includes it, unless its
 * own density is stated.
 */
export function createMascaraTube(
  params: AutoMovieArchetypeMakeupItem.IMascaraTubeParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, mascara, colors, ...fixed } = params;
  const painted = { ...MAKEUP_ITEM_COLORS, ...colors };
  const tubeLength = quantity<Dimension>("tubeLength");
  const tubeDiameter = quantity<Dimension>("tubeDiameter");
  const tubeRadius = scaled(0.5, tubeDiameter);
  const wall = quantity<Dimension>("wallThickness");
  const edge = scaled(0.5, wall);
  const capRadius = scaled(0.5, quantity<Dimension>("capDiameter"));
  const neckRadius = difference<Dimension>(capRadius, wall);
  const mouthRadius = difference<Dimension>(capRadius, scaled(2, wall));
  const neckHeight = quantity<Dimension>("neckLength");
  const contents =
    mascara === undefined
      ? null
      : contentsOf<Dimension>({
          id: "mascaraRoom",
          shape: {
            type: "cylinder",
            radius: difference(tubeRadius, wall),
            height: difference(tubeLength, scaled(2, wall)),
          },
          color: painted.mascara,
          on: { part: "tubeBottom", align: { y: "max" } },
          share: mascara.level,
          repose: 90,
          density: mascara.density,
        });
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
                ...authoredLimits<Dimension>(MAKEUP_ITEM_UNITS, {
                  neckLength: "The neck stands out of the shoulder.",
                }),
              },
              // Estimates, which stand until the author states the sizes.
              laws: {
                neckLength: scaled(0.4, quantity<Dimension>("capLength")),
              },
            },
            mascaraWand: {},
          },
        },
      },
      // Every row orders the diameters or lengths of tube, cap and neck.
      constraints: [
        {
          terms: { capLength: 1, neckLength: -1 },
          minimum: 0,
          reason: "The neck ends inside the cap.",
        },
        {
          terms: { tubeLength: 1, wallThickness: -2 },
          minimum: 0,
          open: "minimum",
          reason: "The tube is hollow between its bottom and its shoulder.",
        },
        {
          // The shoulder's top is half a wall narrower than the tube all round,
          // and the neck a whole wall narrower than the cap.
          terms: { tubeDiameter: 1, capDiameter: -1, wallThickness: 1 },
          minimum: 0,
          reason: "The neck stands on the tube's shoulder.",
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
          stations: [
            { y: 0, outer: difference(tubeRadius, edge) },
            { y: edge, outer: tubeRadius },
            { y: wall, outer: tubeRadius },
          ],
        },
        color: painted.tube,
        surface: "plastic",
      },
      {
        id: "tube",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: tubeRadius, inner: difference(tubeRadius, wall) },
            {
              y: difference(tubeLength, scaled(2, wall)),
              outer: tubeRadius,
              inner: difference(tubeRadius, wall),
            },
          ],
        },
        color: painted.tube,
        surface: "plastic",
      },
      {
        id: "shoulder",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: tubeRadius, inner: mouthRadius },
            { y: edge, outer: tubeRadius, inner: mouthRadius },
            { y: wall, outer: difference(tubeRadius, edge), inner: mouthRadius },
          ],
        },
        color: painted.tube,
        surface: "plastic",
      },
      {
        id: "neck",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: neckRadius, inner: mouthRadius },
            { y: neckHeight, outer: neckRadius, inner: mouthRadius },
          ],
        },
        color: painted.tube,
        surface: "plastic",
      },
      ...(contents?.parts ?? []),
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
      ...(contents?.connections ?? []),
    ],
    ...(contents === null ? {} : { outputs: contents.outputs, rig: contents.rig }),
    sites: touching([
      {
        id: "tubeBody",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: scaled(0.5, tubeLength) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: tubeDiameter,
        length: tubeLength,
      },
      {
        id: "wandSeat",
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
type Dimension = AutoMovieArchetypeMakeupItem.Dimension;

type Affordance = AutoMovieArchetypeMakeupItem.Affordance;
