import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import { difference as sub } from "../authored-measures/difference";
import { scaled as mul } from "../authored-measures/scaled";
import { sum as add } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { drawWindowCovering } from "./drawWindowCovering";

type Affordance = AutoMovieArchetypeWindowCovering.Affordance;
type Dimension = AutoMovieArchetypeWindowCovering.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** The four ladder cords: the share of the width and the edge each hangs at. */
const LADDER = [
  { id: "ladder-left-front", across: 0.35, edge: 1 },
  { id: "ladder-left-back", across: 0.35, edge: -1 },
  { id: "ladder-right-front", across: -0.35, edge: 1 },
  { id: "ladder-right-back", across: -0.35, edge: -1 },
] as const;

/** Colours of the painted slats and rails, of the fittings and of the cords. */
const PAINT = "#e9edf2";
const FITTING = "#c0c4ca";
const CORD = "#d6d3ca";

/**
 * A venetian blind: head rail, tilting slats on ladder cords, bottom bar, tilt
 * wand and lift cord.
 *
 * The bottom bar rises on the slider `lift` and picks the slats up one after
 * another, the lowest first, until they lie stacked below the head rail.
 */
export function createVenetianBlindsArchetype(
  params: AutoMovieArchetypeWindowCovering.IBlindsParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const width = { dimension: "width" } as const;
  const drop = { dimension: "drop" } as const;
  const headHeight = { dimension: "headHeight" } as const;
  const headDepth = { dimension: "headDepth" } as const;
  const bottomHeight = { dimension: "bottomHeight" } as const;
  const slatDepth = { dimension: "slatDepth" } as const;
  const wandLength = { dimension: "wandLength" } as const;
  const wandDiameter = { dimension: "wandDiameter" } as const;
  const cordLength = { dimension: "cordLength" } as const;
  const cordRadius = mul<Dimension>(0.5, { dimension: "cordDiameter" });
  const tasselLength = { dimension: "tasselLength" } as const;
  const tasselDiameter = { dimension: "tasselDiameter" } as const;
  const tasselRadius = mul<Dimension>(0.5, tasselDiameter);
  const fitting = mul<Dimension>(0.5, headHeight);
  // The slats, from the lowest up, share the run between the two rails evenly.
  const slats = Array.from({ length: params.slatCount }, (_, slat) => slat);
  const run = sub(sub<Dimension>(drop, headHeight), bottomHeight);
  const stackPitch = { dimension: "stackPitch" } as const;
  const barTop = add(
    sub<Dimension>({ dimension: "mountHeight" }, drop),
    bottomHeight,
  );

  const box = (id: string, side: 1 | -1): Node<IAutoMovieModelConnection> => ({
    parent: {
      part: "head-rail",
      align: { x: side === 1 ? "max" : "min", y: "min", z: "max" },
      offset: { x: mul(-side, headHeight) },
    },
    child: { part: id, align: { y: "min", z: "min" } },
  });
  const wandEnd = { part: "tilter", align: { y: "min" } } as const;
  const upright = {
    out: { x: 0, y: 0, z: 1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "windowCovering",
    name: "venetian blinds",
    draw: drawWindowCovering(params, seed),
    // The bar hangs lowest at rest, and the tassel with the blind raised.
    relations: [{ type: "above", things: ["bottom-bar", "tassel"] }],
    parts: [
      boxPart<Dimension>("head-rail", width, headHeight, headDepth, PAINT),
      ...slats.map((slat) =>
        boxPart<Dimension>(
          `slat-${slat}`,
          width,
          { dimension: "slatThickness" },
          slatDepth,
          PAINT,
        ),
      ),
      boxPart<Dimension>("bottom-bar", width, bottomHeight, slatDepth, PAINT),
      boxPart<Dimension>("tilter", fitting, fitting, fitting, FITTING),
      boxPart<Dimension>("cord-lock", fitting, fitting, fitting, FITTING),
      {
        id: "wand",
        shape: {
          type: "strut",
          radius: mul(0.5, wandDiameter),
          from: wandEnd,
          to: { ...wandEnd, offset: { y: mul(-1, wandLength) } },
        },
        surface: "plastic",
        color: "#f4f6f8",
      },
      {
        id: "tassel",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: mul(0.8, tasselRadius) },
            { y: mul(0.15, tasselLength), outer: tasselRadius },
            { y: mul(0.5, tasselLength), outer: mul(0.85, tasselRadius) },
            { y: tasselLength, outer: mul(0.4, tasselRadius) },
          ],
        },
        surface: "plastic",
        color: "#f4f6f8",
      },
    ],
    lines: [
      ...LADDER.map(
        ({ id, across, edge }): Node<IAutoMovieModelLine> => {
          const at = { x: mul(across, width), z: mul(0.5 * edge, slatDepth) };
          return {
            id,
            radius: mul(0.5, cordRadius),
            color: CORD,
            from: { part: "head-rail", align: { y: "min" }, offset: at },
            to: { part: "bottom-bar", align: { y: "max" }, offset: at },
          };
        },
      ),
      {
        id: "cord",
        radius: cordRadius,
        color: CORD,
        from: { part: "cord-lock", align: { y: "min" } },
        to: { part: "tassel", align: { y: "max" } },
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: { dimension: "mountHeight" } },
        },
        child: { part: "head-rail", align: { y: "max" } },
      },
      ...slats.map(
        (slat): Node<IAutoMovieModelConnection> => ({
          parent: {
            part: null,
            spread: {
              index: slat,
              count: params.slatCount,
              course: {
                type: "line",
                along: "y",
                align: "min",
                length: run,
                space: "evenly",
              },
            },
            offset: { y: barTop },
          },
          child: { part: `slat-${slat}` },
        }),
      ),
      {
        parent: { part: null, offset: { y: barTop } },
        child: { part: "bottom-bar", align: { y: "max" } },
      },
      box("tilter", 1),
      box("cord-lock", -1),
      {
        parent: {
          part: "cord-lock",
          align: { y: "min" },
          offset: { y: mul(-1, cordLength) },
        },
        child: { part: "tassel", align: { y: "max" } },
      },
    ],
    joints: [
      {
        id: "lift",
        kind: "slider",
        // The highest slat's stop below the head rail also stops the bar.
        at: { part: "bottom-bar", axes: "model", facing: upright },
        carries: ["bottom-bar"],
        rides: null,
      },
      {
        id: "cordPull",
        kind: "slider",
        at: {
          part: "tassel",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: -1, z: 0 } },
        },
        follows: { type: "ratio", id: "lift", ratio: 1, reversible: true },
        carries: ["tassel"],
        rides: null,
      },
      {
        id: "slatTilt",
        kind: "knob",
        at: {
          part: "wand",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: { dimension: "tiltTravel" },
        reverse: { dimension: "tiltTravel" },
        carries: ["wand"],
        rides: null,
      },
      ...slats.flatMap(
        (slat): readonly Node<IAutoMovieModelJoint<Affordance>>[] => [
          {
            id: `slatLift${slat}`,
            kind: "slider",
            at: {
              part: `slat-${slat}`,
              axes: "model",
              facing: upright,
            },
            // The slat hangs still until the stack below reaches it.
            follows: {
              type: "pickup",
              ...(slat === 0
                ? {
                    id: "lift",
                    point: { part: "bottom-bar", align: { y: "max" } },
                  }
                : {
                    id: `slatLift${slat - 1}`,
                    point: { part: `slat-${slat - 1}` },
                  }),
              against: { part: `slat-${slat}` },
              gap: stackPitch,
            },
            ...(slat === params.slatCount - 1
              ? {
                  travel: {
                    point: { part: `slat-${slat}` },
                    plane: {
                      part: "head-rail",
                      align: { y: "min" },
                      offset: { y: mul<Dimension>(-1, stackPitch) },
                    },
                  },
                }
              : {}),
            carries: [],
            rides: null,
          },
          {
            id: `slat${slat}`,
            kind: "hinge",
            at: {
              part: `slat-${slat}`,
              facing: {
                out: { x: 1, y: 0, z: 0 },
                along: { x: 0, y: 0, z: 1 },
              },
            },
            follows: { type: "ratio", id: "slatTilt", ratio: 1 },
            carries: [`slat-${slat}`],
            rides: `slatLift${slat}`,
          },
        ],
      ),
    ],
    sites: touching([
      {
        id: "tiltWand",
        kind: "handle",
        symmetry: "round",
        at: { part: "wand", axes: "model", facing: upright },
        grip: "precision",
        aperture: wandDiameter,
        length: wandLength,
      },
      {
        id: "liftCord",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "tassel",
          align: { y: "center" },
          axes: "model",
          facing: upright,
        },
        grip: "precision",
        aperture: tasselDiameter,
        length: tasselLength,
      },
      {
        id: "bottomBar",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "bottom-bar",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: bottomHeight,
        length: width,
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
