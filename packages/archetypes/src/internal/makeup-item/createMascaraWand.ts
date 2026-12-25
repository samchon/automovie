import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { bentByShare } from "../bending-parts/bentByShare";
import { touching } from "../contact-surfaces/touching";
import { MAKEUP_ITEM_COLORS } from "./MAKEUP_ITEM_COLORS";
import { MAKEUP_ITEM_BUILDS } from "./MAKEUP_ITEM_BUILDS";
import { MAKEUP_ITEM_UNITS } from "./MAKEUP_ITEM_UNITS";
import { makeupCoat } from "./makeupCoat";

/**
 * A mascara wand out of its tube, lying toward `+Z` on the rim of its cap and on
 * its brush: a cap with a hollow skirt, a rod and a brush.
 *
 * With a stated `give` the channel `lean` bends the brush to either side, away from the
 * lashes it goes through. With a stated `mascara` the channel `mascara` brings it on the
 * brush, from none to all over.
 */
export function createMascaraWand(
  params: AutoMovieArchetypeMakeupItem.IMascaraWandParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, give, mascara, build, colors, ...fixed } = params;
  const { belly: widest, tip, end, root } = { ...MAKEUP_ITEM_BUILDS.mascaraWand, ...build };
  const painted = { ...MAKEUP_ITEM_COLORS, ...colors };
  const wall = quantity<Dimension>("wallThickness");
  const capLength = quantity<Dimension>("capLength");
  const capDiameter = quantity<Dimension>("capDiameter");
  const capRadius = scaled(0.5, capDiameter);
  const neckRadius = difference<Dimension>(capRadius, wall);
  const stemLength = quantity<Dimension>("stemLength");
  const stemRadius = scaled(0.5, quantity<Dimension>("stemDiameter"));
  const brushLength = quantity<Dimension>("brushLength");
  const brushRadius = scaled(0.5, quantity<Dimension>("brushDiameter"));
  const belly = scaled(widest, brushLength);
  const restSpan = sum<Dimension>(stemLength, belly);
  const cosTilt = {
    function: "cos" as const,
    of: {
      function: "atan" as const,
      of: {
        operator: "/" as const,
        left: difference<Dimension>(brushRadius, capRadius),
        right: restSpan,
      },
    },
  };
  const head = {
    type: "loft",
    outer: [
      { y: 0, radius: stemRadius },
      { y: belly, radius: brushRadius },
      { y: brushLength, radius: scaled(tip, brushRadius) },
    ],
  } as const;
  const coat =
    mascara === undefined
      ? null
      : makeupCoat({ channel: "mascara", material: "mascaraCoat", color: mascara });
  const bend = bentByShare<Dimension>({
    name: "lean",
    part: "brush",
    about: { x: 1, y: 0, z: 0 },
    sag: give,
    length: brushLength,
    held: "first",
    bothWays: true,
    ...(coat === null ? {} : { coat: "mascaraCoat" }),
  });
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
                ...authoredLimits<Dimension>(MAKEUP_ITEM_UNITS, {
                  skirtDepth: "The skirt takes the tube's neck.",
                }),
              },
              // Estimates, which stand until the author states the sizes.
              laws: {
                skirtDepth: scaled(0.45, capLength),
              },
            },
          },
        },
      },
      // Every row orders the lengths or widths of tube, cap, rod and brush.
      constraints: [
        {
          terms: { capLength: 1 - end.length - root, skirtDepth: -1 },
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
      ],
    },
    // Cap and brush bear on the table, and the rod between them stays over it.
    relations: [{ type: "above", things: ["stem"] }],
    parts: [
      {
        id: "capSkirt",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: capRadius, inner: neckRadius },
            { y: skirtDepth, outer: capRadius, inner: neckRadius },
          ],
        },
        color: painted.cap,
        surface: "plastic",
      },
      {
        id: "cap",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(end.radius, capRadius) },
            { y: scaled(end.length, capLength), outer: capRadius },
            { y: solid, outer: capRadius },
          ],
        },
        color: painted.cap,
        surface: "plastic",
      },
      {
        id: "stem",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: stemRadius },
            {
              y: sum(sum(skirtDepth, scaled(root, capLength)), stemLength),
              outer: stemRadius,
            },
          ],
        },
        color: painted.rod,
        surface: "plastic",
      },
      {
        id: "brush",
        shape: head,
        color: painted.brush,
        surface: "fabric",
      },
      ...(coat === null
        ? []
        : [{ id: "mascaraCoat", shape: head, material: "mascaraCoat", density: 0 }]),
    ],
    connections: [
      {
        // The rim and the widest bristles lie on the table, so the axis runs from
        // the one's radius to the other's.
        parent: {
          part: null,
          offset: { y: { operator: "*", left: capRadius, right: cosTilt } },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: {
              to: {
                part: null,
                offset: {
                  y: { operator: "*", left: brushRadius, right: cosTilt },
                  z: { operator: "*", left: restSpan, right: cosTilt },
                },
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
      ...(coat === null
        ? []
        : [{ parent: { part: "brush" }, child: { part: "mascaraCoat" } }]),
    ],
    ...(coat === null ? {} : { materials: coat.materials, outputs: coat.outputs }),
    ...(bend.bends === undefined ? {} : { bends: bend.bends }),
    ...(give === undefined && coat === null
      ? {}
      : {
          rig: {
            channels: [...(bend.rig?.channels ?? []), ...(coat?.channels ?? [])],
          },
        }),
    sites: touching([
      {
        id: "capGrip",
        symmetry: "round",
        at: {
          part: "cap",
          align: { y: "center" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: capDiameter,
        length: solid,
      },
      {
        id: "seat",
        at: {
          part: "capSkirt",
          align: { y: "max" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "wandTip",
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
type Dimension = AutoMovieArchetypeMakeupItem.Dimension;

type Affordance = AutoMovieArchetypeMakeupItem.Affordance;
