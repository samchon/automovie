import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { MAKEUP_ITEM_UNITS } from "./MAKEUP_ITEM_UNITS";

type Dimension = AutoMovieArchetypeMakeupItem.Dimension;
type Affordance = AutoMovieArchetypeMakeupItem.Affordance;

const COLOR: string = "#8a2f52";

/**
 * A mascara wand out of its tube, lying toward `+Z` on the rim of its cap and on
 * its brush: a cap with a hollow skirt, a rod and a brush.
 *
 * @todo Waits for a brush of the engine whose bristles bend sideways under a
 *   load, and for a stuff that passes from one thing to another. Then `brush`
 *   gives way to the lashes and leaves the tube's mascara on them.
 */
export function createMascaraWand(
  params: AutoMovieArchetypeMakeupItem.IMascaraWandParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const wall = quantity<Dimension>("wallThickness");
  const capLength = quantity<Dimension>("capLength");
  const capDiameter = quantity<Dimension>("capDiameter");
  const capRadius = scaled(0.5, capDiameter);
  const neckRadius = difference<Dimension>(capRadius, wall);
  const stemLength = quantity<Dimension>("stemLength");
  const stemRadius = scaled(0.5, quantity<Dimension>("stemDiameter"));
  const brushLength = quantity<Dimension>("brushLength");
  const brushRadius = scaled(0.5, quantity<Dimension>("brushDiameter"));
  const belly = scaled(0.5, brushLength);
  const skirtDepth = quantity<Dimension>("skirtDepth");
  /** The cap's length beyond its hollow skirt. */
  const solid = difference<Dimension>(capLength, skirtDepth);
  return {
    type: "model",
    location,
    id: id ?? "makeupItem",
    name: "mascara wand",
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
            mascaraTube: {},
            mascaraWand: {
              limits: {
                ...authoredLimits(MAKEUP_ITEM_UNITS, {
                  tubeLength: "The wand fits a tube of positive length.",
                  wallThickness: "The tube and cap walls have a thickness.",
                  capLength: "The cap has a positive length.",
                  capDiameter: "The cap is a positive diameter.",
                  stemLength: "The rod has a positive length.",
                  stemDiameter: "The rod is a positive diameter.",
                  brushLength: "The brush has a positive length.",
                  brushDiameter: "The brush is a positive diameter.",
                  mass: "The wand has a positive mass.",
                }),
                ...statedLimits<Dimension>(fixed, MAKEUP_ITEM_UNITS, {
                  skirtDepth: "The skirt takes the tube's neck.",
                }),
              },
              laws: openLaws<Dimension>(fixed, {
                skirtDepth: scaled(0.45, capLength),
              }),
            },
          },
        },
      },
      // Every row orders the lengths or widths of tube, cap, rod and brush.
      constraints: [
        {
          terms: { capLength: 0.85, skirtDepth: -1 },
          minimum: 0,
          reason: "The cap is closed beyond its skirt.",
        },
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
    stands: true,
    parts: [
      {
        id: "capSkirt",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: capRadius, inner: neckRadius },
            { y: skirtDepth, outer: capRadius, inner: neckRadius },
          ],
        },
        color: COLOR,
        surface: "plastic",
      },
      {
        id: "cap",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: scaled(0.8, capRadius) },
            { y: scaled(0.1, capLength), outer: capRadius },
            { y: solid, outer: capRadius },
          ],
        },
        color: COLOR,
        surface: "plastic",
      },
      {
        id: "stem",
        shape: {
          type: "tube",
          segments: 16,
          stations: [
            { y: 0, outer: stemRadius },
            {
              y: sum(sum(skirtDepth, scaled(0.05, capLength)), stemLength),
              outer: stemRadius,
            },
          ],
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
            { y: 0, outer: stemRadius },
            { y: belly, outer: brushRadius },
            { y: brushLength, outer: scaled(0.4, brushRadius) },
          ],
        },
        color: "#111013",
        surface: "fabric",
      },
    ],
    connections: [
      {
        // The rim and the widest bristles lie on the table, so the axis runs from
        // the one's radius to the other's.
        parent: {
          part: null,
          offset: { y: capRadius },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: {
              to: {
                part: null,
                offset: { y: brushRadius, z: sum(stemLength, belly) },
              },
            },
          },
        },
        child: {
          part: "capSkirt",
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      {
        parent: { part: "capSkirt", align: { y: "min" } },
        child: { part: "cap", align: { y: "max" } },
      },
      {
        // The rod starts inside the solid end of the cap.
        parent: {
          part: "capSkirt",
          align: { y: "max" },
          offset: { y: stemLength },
        },
        child: { part: "stem", align: { y: "max" } },
      },
      {
        parent: { part: "stem", align: { y: "max" } },
        child: { part: "brush", align: { y: "min" } },
      },
    ],
    sites: touching([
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
        length: solid,
      },
      {
        id: "seat",
        kind: "socket",
        at: {
          part: "capSkirt",
          align: { y: "max" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "wandTip",
        kind: "surface",
        direction: "along",
        at: { part: "brush", align: { y: "max" } },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "plastic",
      rests: "plastic",
    },
  };
}
