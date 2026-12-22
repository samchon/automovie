import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelShape,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { RACKET_HEAD_COLORS } from "./RACKET_HEAD_COLORS";
import { RACKET_NAMES } from "./RACKET_NAMES";
import { RACKET_PADEL_RIM_SEGMENTS } from "./RACKET_PADEL_RIM_SEGMENTS";
import { TENNIS_RACKET_HEAD_RIM_STATIONS } from "./TENNIS_RACKET_HEAD_RIM_STATIONS";
import { TENNIS_RACKET_HEAD_STRING_GAUGE } from "./TENNIS_RACKET_HEAD_STRING_GAUGE";
import { TENNIS_RACKET_HEAD_STRING_SEAT_DEPTH } from "./TENNIS_RACKET_HEAD_STRING_SEAT_DEPTH";
import { TENNIS_RACKET_HEAD_STRING_SEAT_LENGTH } from "./TENNIS_RACKET_HEAD_STRING_SEAT_LENGTH";

/**
 * A round handle from the butt, a throat where the head stands off it, and the
 * head. A tennis head shows a perforated frame with a split throat and a
 * Babolat-style 16 by 19 string bed; an undrawn plate in the frame's outline
 * carries its mass and meets the ball.
 */
export function declareRacket(
  params: Pick<AutoMovieArchetypeRacket.IParams, "id" | "location" | "kind">,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeRacket.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRacket.Affordance,
  AutoMovieArchetypeRacket.Dimension
> {
  const headWidth = { dimension: "headWidth" } as const;
  const headLength = { dimension: "headLength" } as const;
  const handleLength = { dimension: "handleLength" } as const;
  const gripDiameter = { dimension: "gripDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  const length = { dimension: "length" } as const;
  const thickness = { dimension: "thickness" } as const;
  const rimWidth = { dimension: "rimWidth" } as const;
  const neckRadius = { dimension: "neckRadius" } as const;
  type Dimension = AutoMovieArchetypeRacket.Dimension;
  type Measure = IAutoMovieModelDeclaration.IBind<number, Dimension>;
  type Element = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
  const { kind } = params;
  const tennis = kind === "tennis";
  const headRadii = {
    x: { operator: "*", left: 0.5, right: headWidth },
    y: { operator: "*", left: 0.5, right: headLength },
  } as const;
  const gripRadius = { operator: "*", left: 0.5, right: gripDiameter } as const;
  const base = { operator: "-", left: length, right: headLength } as const;
  const halfDepth = { operator: "*", left: 0.5, right: thickness } as const;
  const head: IAutoMovieModelDeclaration.IBind<IAutoMovieModelShape, Dimension> =
    kind === "padel"
      ? {
          type: "extrusion",
          outer: [
            {
              center: { x: 0, y: 0 },
              radii: headRadii,
              from: 0,
              to: 360,
              segments: RACKET_PADEL_RIM_SEGMENTS,
            },
          ],
          depth: thickness,
        }
      : { type: "box", width: headWidth, height: headLength, depth: thickness };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "racket",
    name: RACKET_NAMES[kind],
    draw,
    parts: [
      {
        id: "handle",
        color: "#2c2f33",
        shape: {
          type: "strut",
          radius: gripRadius,
          from: { part: null },
          to: { part: null, offset: { y: handleLength } },
        },
      },
      ...(kind !== "tableTennis"
        ? [
            {
              id: "throat",
              color: "#8a8d91",
              opacity: tennis ? 0 : 1,
              shape: {
                type: "strut",
                radius: halfDepth,
                from: { part: "handle", align: { y: "max" } },
                to: { part: "head", align: { y: "min" } },
              },
            } satisfies Element,
          ]
        : []),
      {
        id: "head",
        color: RACKET_HEAD_COLORS[kind],
        // Authored, against the other parts: a strung or cored head beside the handle.
        density: 0.3,
        opacity: tennis ? 0 : 1,
        shape: head,
      },
      ...(tennis ? tennisHead() : []),
    ],
    connections: [
      {
        parent: { part: "handle", align: { y: "min" }, offset: { y: base } },
        child: { part: "head", align: { y: "min" } },
      },
      ...(tennis
        ? ([
            { parent: { part: "head" }, child: { part: "head-rim" } },
            {
              // The cross strings' front lies flush with the frame's face.
              parent: {
                part: "head",
                offset: { z: { operator: "-", left: halfDepth, right: TENNIS_RACKET_HEAD_STRING_GAUGE } },
              },
              child: { part: "head-strings" },
            },
          ] satisfies IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension>[])
        : []),
    ],
    sites: [
      ...(tennis
        ? [
            {
              id: "throat",
              kind: "handle",
              symmetry: "none",
              at: {
                part: "head-rim",
                limb: { hole: 1, side: "x-min", face: "z-min" },
              },
              grip: "power",
            } satisfies IAutoMovieModelSite<AutoMovieArchetypeRacket.Affordance>,
          ]
        : []),
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: gripDiameter,
        length: handleLength,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "head",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: headWidth,
        depth: headLength,
      },
      {
        id: "sweetSpot",
        kind: "surface",
        direction: "along",
        at: { part: "head" },
      },
    ],
    physics: {
      mass,
      material: "composite",
      acoustic: kind === "tableTennis" ? "wood" : "plastic",
    },
  };

  /** The drawn frame and strings, about the head's centre. */
  function tennisHead(): Element[] {
    const gripTop = {
      operator: "-",
      left: { operator: "-", left: handleLength, right: base },
      right: headRadii.y,
    } as const;
    const inset = { operator: "*", left: -0.5, right: rimWidth } as const;
    const foot: Measure = { operator: "+", left: gripTop, right: inset };
    const fork: Measure = {
      operator: "+", left: gripTop, right: { operator: "*", left: 2, right: rimWidth },
    };
    const neck = {
      left: { operator: "*", left: -1, right: neckRadius },
      right: neckRadius,
    } as const;
    const prong = {
      left: { operator: "*", left: -0.5, right: neckRadius },
      right: { operator: "*", left: 0.5, right: neckRadius },
    } as const;
    const opening = {
      center: { x: 0, y: 0 },
      radii: {
        x: { operator: "-", left: headRadii.x, right: rimWidth },
        y: { operator: "-", left: headRadii.y, right: rimWidth },
      },
      from: 0,
      to: 360,
      segments: TENNIS_RACKET_HEAD_RIM_STATIONS,
    } as const;
    return [
      {
        id: "head-rim",
        color: "#364451",
        drawn: true,
        shape: {
          type: "extrusion",
          // The oval runs round from shoulder to shoulder, then to the neck.
          outer: [
            {
              center: { x: 0, y: 0 },
              radii: headRadii,
              from: -45,
              to: 225,
              segments: (3 * TENNIS_RACKET_HEAD_RIM_STATIONS) / 4,
            },
            { x: neck.left, y: foot },
            { x: neck.right, y: foot },
          ],
          holes: [
            [opening],
            [
              {
                center: { x: 0, y: inset },
                radii: headRadii,
                from: 247.5,
                to: 292.5,
                segments: TENNIS_RACKET_HEAD_RIM_STATIONS / 8,
              },
              { x: prong.right, y: fork },
              { x: prong.left, y: fork },
            ],
          ],
          depth: thickness,
        },
      },
      {
        id: "head-strings",
        color: RACKET_HEAD_COLORS.tennis,
        shape: {
          type: "net",
          outline: [opening],
          columns: 16,
          rows: 19,
          width: TENNIS_RACKET_HEAD_STRING_GAUGE,
          depth: TENNIS_RACKET_HEAD_STRING_GAUGE,
          lap: -TENNIS_RACKET_HEAD_STRING_GAUGE,
          seat: {
            length: TENNIS_RACKET_HEAD_STRING_SEAT_LENGTH,
            depth: TENNIS_RACKET_HEAD_STRING_SEAT_DEPTH,
          },
        },
      },
    ];
  }
}
