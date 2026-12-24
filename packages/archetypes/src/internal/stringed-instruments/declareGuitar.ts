import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeGuitar } from "../../models/music/AutoMovieArchetypeGuitar";
import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import { STRINGED_CONSTRUCTION_EBONY } from "./STRINGED_CONSTRUCTION_EBONY";
import { STRINGED_CONSTRUCTION_FRETS } from "./STRINGED_CONSTRUCTION_FRETS";
import { STRINGED_CONSTRUCTION_WOOD } from "./STRINGED_CONSTRUCTION_WOOD";
import { declareStrings } from "./declareStrings";

/**
 * A steel-string guitar lying on its back: the body from its tail at `-X` to
 * the neck joint at the origin, the neck from there to the nut at the
 * fourteenth fret's distance, and the headstock beyond.
 *
 * The frets and strings lie in the soundboard's plane. `fret<n>` is where a
 * fingertip stops the strings behind the `n`th fret, midway to fret `n - 1`:
 * the frets are the equal-tempered stops of the scale length from the nut.
 */
export function declareGuitar(
  params: AutoMovieArchetypeGuitar.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeInstrument.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGuitar.Affordance,
  AutoMovieArchetypeInstrument.Dimension
> {
  const nut = { dimension: "nut" } as const;
  const saddle = { dimension: "saddle" } as const;
  const bodyLength = { dimension: "bodyLength" } as const;
  const bodyWidth = { dimension: "bodyWidth" } as const;
  const bodyDepth = { dimension: "bodyDepth" } as const;
  const mass = { dimension: "mass" } as const;
  const guitarNeckReach = { dimension: "guitarNeckReach" } as const;
  const guitarFingerboardLength = { dimension: "guitarFingerboardLength" } as const;
  const guitarFingerboardMidWidth = { dimension: "guitarFingerboardMidWidth" } as const;
  const guitarFretSpan = { dimension: "guitarFretSpan" } as const;
  const neck = { dimension: "neckThickness" } as const;
  const end = { part: "neck", align: { x: "max", y: "max" } } as const;
  const bridge = { operator: "*", left: -1, right: { dimension: "scale" } } as const;
  function cross(side: 1 | -1): IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelAnchor, AutoMovieArchetypeInstrument.Dimension
  > {
    return {
      part: null,
      cast: {
        from: { ...end, offset: { z: { operator: "*", left: nut, right: side / 2 } } },
        toward: {
          to: { ...end, offset: { x: bridge, z: { operator: "*", left: saddle, right: side / 2 } } },
        },
        stop: { plane: { part: null, turn: { z: -90 } } },
      },
    };
  }
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "instrument",
    name: "guitar",
    draw,
    parts: [
      {
        id: "body",
        shape: {
          type: "box",
          width: bodyLength,
          height: bodyDepth,
          depth: bodyWidth,
        },
        color: STRINGED_CONSTRUCTION_WOOD,
      },
      {
        id: "neck",
        shape: {
          type: "box",
          width: guitarNeckReach,
          height: neck,
          depth: guitarFingerboardMidWidth,
        },
        color: STRINGED_CONSTRUCTION_EBONY,
      },
      {
        id: "headstock",
        shape: {
          type: "box",
          width: params.head,
          height: { operator: "/", left: neck, right: 2 },
          depth: { operator: "*", left: nut, right: params.headWidthRatio },
        },
        color: STRINGED_CONSTRUCTION_WOOD,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "body", align: { x: "max", y: "min" } },
      },
      {
        parent: { part: "body", align: { x: "max", y: "max" } },
        child: { part: "neck", align: { x: "min", y: "max" } },
      },
      {
        parent: end,
        child: { part: "headstock", align: { x: "min", y: "max" } },
      },
    ],
    sites: [
      {
        id: "lap",
        kind: "surface",
        materialPart: "body",
        at: {
          part: "body",
          align: { z: params.handed === "left" ? "min" : "max" },
          facing: {
            out: { x: 0, y: 0, z: params.handed === "left" ? -1 : 1 },
            along: "x",
          },
        },
        width: bodyLength,
        depth: bodyDepth,
      },
      {
        id: "strapTail",
        kind: "hook",
        materialPart: "body",
        at: {
          part: "body",
          align: { x: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: "z" },
        },
      },
      {
        id: "strapHeel",
        kind: "hook",
        materialPart: "body",
        at: {
          part: "body",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: "z" },
        },
      },
      ...declareStrings<AutoMovieArchetypeInstrument.Dimension>(
        6,
        { at: end, span: nut },
        { at: { ...end, offset: { x: bridge } }, span: saddle },
        params.handed,
      ),
      {
        id: "neck",
        kind: "bar",
        symmetry: "half",
        at: { part: "neck", align: { y: "max" } },
        grip: "power",
        length: guitarNeckReach,
      },
      {
        id: "body",
        kind: "surface",
        at: {
          part: "body",
          align: { x: "max", y: "max" },
          offset: { x: { operator: "*", left: guitarFingerboardLength, right: -0.5 } },
        },
        width: guitarFingerboardLength,
        depth: saddle,
      },
    ],
    repeats: [
      {
        sites: [
          {
            id: "fret",
            kind: "bar",
            symmetry: "half",
            at: {
              part: null,
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 0, y: 0, z: -1 },
              },
            },
            length: { between: [cross(1), cross(-1)] },
          },
        ],
        at: {
          ...end,
          offset: { x: { operator: "*", left: { dimension: "guitarFretStart" }, right: -1 } },
          turn: { y: 180 },
        },
        course: {
          type: "line",
          along: "x",
          align: "min",
          length: guitarFretSpan,
          space: { octave: 12 },
        },
        count: STRINGED_CONSTRUCTION_FRETS,
        first: 1,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
