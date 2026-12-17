import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelShape,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeRacket } from "../../sport/equipment/AutoMovieArchetypeRacket";
import { RACKET_HEAD_COLORS } from "./RACKET_HEAD_COLORS";
import { RACKET_NAMES } from "./RACKET_NAMES";
import { RACKET_PADEL_RIM_SEGMENTS } from "./RACKET_PADEL_RIM_SEGMENTS";
import { RACKET_THICKNESS } from "./RACKET_THICKNESS";
import { TENNIS_RACKET_HEAD_RIM_STATIONS } from "./TENNIS_RACKET_HEAD_RIM_STATIONS";
import { TENNIS_RACKET_HEAD_RIM_WIDTH } from "./TENNIS_RACKET_HEAD_RIM_WIDTH";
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
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeRacket.Dimension,
    { kind: AutoMovieArchetypeRacket.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRacket.Affordance,
  AutoMovieArchetypeRacket.Dimension
> {
  const { length, headWidth, headLength, handleLength, gripDiameter, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeRacket.Dimension, number>
    >;
  const { kind } = dimensions.choices;
  const tennis: boolean = kind === "tennis";
  const thick: number = RACKET_THICKNESS[kind];
  const base: number = length - headLength;
  const head: IAutoMovieModelShape =
    kind === "padel"
      ? {
          type: "extrusion",
          outer: [
            {
              center: { x: 0, y: 0 },
              radii: { x: headWidth / 2, y: headLength / 2 },
              from: 0,
              to: 360,
              segments: RACKET_PADEL_RIM_SEGMENTS,
            },
          ],
          depth: thick,
        }
      : { type: "box", width: headWidth, height: headLength, depth: thick };
  return {
    id,
    name: RACKET_NAMES[kind],
    dimensions,
    parts: [
      {
        id: "handle",
        color: "#2c2f33",
        shape: {
          type: "strut",
          radius: gripDiameter / 2,
          from: { part: null },
          to: { part: null, offset: { y: handleLength } },
        },
      },
      ...(base > handleLength
        ? [
            {
              id: "throat",
              color: "#8a8d91",
              opacity: tennis ? 0 : 1,
              shape: {
                type: "strut",
                radius: thick / 2,
                from: { part: "handle", align: { y: "max" } },
                to: { part: "head", align: { y: "min" } },
              },
            } satisfies IAutoMovieModelElement,
          ]
        : []),
      {
        id: "head",
        color: RACKET_HEAD_COLORS[kind],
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
                offset: { z: thick / 2 - TENNIS_RACKET_HEAD_STRING_GAUGE },
              },
              child: { part: "head-strings" },
            },
          ] satisfies IAutoMovieModelConnection[])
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
  function tennisHead(): IAutoMovieModelElement[] {
    const gripTop: number = handleLength - base - headLength / 2;
    // The neck is as wide as the plate fits inside the round grip.
    const neck: number = Math.sqrt(
      (gripDiameter / 2) ** 2 - (thick / 2) ** 2,
    );
    const foot: number = gripTop - TENNIS_RACKET_HEAD_RIM_WIDTH / 2;
    const fork: number = gripTop + 2 * TENNIS_RACKET_HEAD_RIM_WIDTH;
    const opening = {
      center: { x: 0, y: 0 },
      radii: {
        x: headWidth / 2 - TENNIS_RACKET_HEAD_RIM_WIDTH,
        y: headLength / 2 - TENNIS_RACKET_HEAD_RIM_WIDTH,
      },
      from: 0,
      to: 360,
      segments: TENNIS_RACKET_HEAD_RIM_STATIONS,
    };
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
              radii: { x: headWidth / 2, y: headLength / 2 },
              from: -45,
              to: 225,
              segments: (3 * TENNIS_RACKET_HEAD_RIM_STATIONS) / 4,
            },
            { x: -neck, y: foot },
            { x: neck, y: foot },
          ],
          holes: [
            [opening],
            [
              {
                center: { x: 0, y: -TENNIS_RACKET_HEAD_RIM_WIDTH / 2 },
                radii: { x: headWidth / 2, y: headLength / 2 },
                from: 247.5,
                to: 292.5,
                segments: TENNIS_RACKET_HEAD_RIM_STATIONS / 8,
              },
              { x: neck / 2, y: fork },
              { x: -neck / 2, y: fork },
            ],
          ],
          depth: thick,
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
