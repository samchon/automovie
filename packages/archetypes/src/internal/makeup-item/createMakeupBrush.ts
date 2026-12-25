import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { authoredLimits } from "../authored-measures/authoredLimits";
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
 * A makeup brush lying along `+Z` on its butt and its bristles: handle, ferrule
 * and a dome of bristles, its axis rising toward the wider end.
 *
 * With a stated `give` the channel `lean` bends the bristles to either side. With a
 * stated `powder` the channel `powder` brings it on them, from none to all over.
 */
export function createMakeupBrush(
  params: AutoMovieArchetypeMakeupItem.IBrushParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, give, powder, build, colors, ...fixed } = params;
  const { belly: thickest } = { ...MAKEUP_ITEM_BUILDS.makeupBrush, ...build };
  const painted = { ...MAKEUP_ITEM_COLORS, ...colors };
  const handleLength = quantity<Dimension>("handleLength");
  const handleDiameter = quantity<Dimension>("handleDiameter");
  const handleRadius = scaled(0.5, handleDiameter);
  const ferruleLength = quantity<Dimension>("ferruleLength");
  const ferruleRadius = scaled(0.5, quantity<Dimension>("ferruleDiameter"));
  const bristleLength = quantity<Dimension>("bristleLength");
  const bristleRadius = scaled(0.5, quantity<Dimension>("bristleDiameter"));
  const buttRadius = scaled(0.5, quantity<Dimension>("buttDiameter"));
  const belly = quantity<Dimension>("bristleBelly");
  const head = {
    type: "loft",
    outer: [
      { y: 0, radius: ferruleRadius },
      { y: belly, radius: bristleRadius },
      { y: bristleLength, radius: scaled(0.5, quantity<Dimension>("bristleTip")) },
    ],
  } as const;
  const coat =
    powder === undefined
      ? null
      : makeupCoat({ channel: "powder", material: "powderCoat", color: powder });
  const bend = bentByShare<Dimension>({
    name: "lean",
    part: "bristles",
    about: { x: 1, y: 0, z: 0 },
    sag: give,
    length: bristleLength,
    held: "first",
    bothWays: true,
    ...(coat === null ? {} : { coat: "powderCoat" }),
  });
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
              limits: {
                ...authoredLimits(MAKEUP_ITEM_UNITS, {
                  handleLength: "The handle has a positive length.",
                  handleDiameter: "The handle is a positive diameter.",
                  ferruleLength: "The ferrule has a positive length.",
                  ferruleDiameter: "The ferrule is a positive diameter.",
                  bristleLength: "The bristles have a positive length.",
                  bristleDiameter: "The bristle head is a positive diameter.",
                  mass: "The brush has a positive mass.",
                }),
                ...authoredLimits<Dimension>(MAKEUP_ITEM_UNITS, {
                  buttDiameter: "The butt is a positive diameter.",
                  bristleBelly: "The bristles widen before they close.",
                  bristleTip: "The bristles end in a round tip.",
                }),
              },
              // Estimates, which stand until the author states the sizes.
              laws: {
                buttDiameter: scaled(0.7, handleDiameter),
                bristleBelly: scaled(0.6, bristleLength),
                bristleTip: scaled(
                  0.3,
                  quantity<Dimension>("bristleDiameter"),
                ),
              },
            },
            mascaraTube: {},
            mascaraWand: {},
          },
        },
      },
      // Every row orders the widths or lengths along the one brush.
      constraints: [
        {
          terms: { handleDiameter: 1, buttDiameter: -1 },
          minimum: 0,
          reason: "The handle narrows toward its butt.",
        },
        {
          terms: { bristleLength: 1, bristleBelly: -1 },
          minimum: 0,
          reason: "The bristles are widest before their tip.",
        },
        {
          terms: { bristleDiameter: 1, bristleTip: -1 },
          minimum: 0,
          reason: "The bristles close toward their tip.",
        },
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
          stations: [
            { y: 0, outer: buttRadius },
            { y: scaled(thickest, handleLength), outer: handleRadius },
            { y: handleLength, outer: ferruleRadius },
          ],
        },
        color: painted.handle,
        surface: "wood",
      },
      {
        id: "ferrule",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: ferruleRadius },
            { y: ferruleLength, outer: ferruleRadius },
          ],
        },
        color: painted.ferrule,
        surface: "aluminium",
      },
      {
        id: "bristles",
        shape: head,
        color: painted.bristles,
        surface: "fabric",
      },
      ...(coat === null
        ? []
        : [{ id: "powderCoat", shape: head, material: "powderCoat", density: 0 }]),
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
      ...(coat === null
        ? []
        : [{ parent: { part: "bristles" }, child: { part: "powderCoat" } }]),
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
        id: "grip",
        symmetry: "round",
        at: {
          part: "handle",
          align: { y: "center" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: handleDiameter,
        length: handleLength,
      },
      {
        id: "tip",
        at: { part: "bristles", align: { y: "max" } },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
      rests: "wood",
    },
  };
}
type Dimension = AutoMovieArchetypeMakeupItem.Dimension;

type Affordance = AutoMovieArchetypeMakeupItem.Affordance;
