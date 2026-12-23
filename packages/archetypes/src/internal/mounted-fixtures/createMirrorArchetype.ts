import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeMirror } from "../../models/architecture/interior/AutoMovieArchetypeMirror";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { MIRROR_BANDS } from "./MIRROR_BANDS";
import { MIRROR_SIZES } from "./MIRROR_SIZES";
import { MIRROR_UNITS } from "./MIRROR_UNITS";

type Dimension = AutoMovieArchetypeMirror.Dimension;

/** Declare a wall mirror or a standing one. */
export function createMirrorArchetype(
  params: AutoMovieArchetypeMirror.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeMirror.Affordance, Dimension> {
  const { kind, location, id, size, source, ...fixed } = params;
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const bottom = quantity<Dimension>("bottom");
  const frame = quantity<Dimension>("frame");
  const offset = quantity<Dimension>("offset");
  const depth = quantity<Dimension>("depth");
  const panel = quantity<Dimension>("panel");
  const foot = quantity<Dimension>("foot");
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "mirror",
    units: MIRROR_UNITS,
    seed,
    fixed,
    limits: { mass: authoredLimit("kg", "The complete mirror has a weight.") },
    choices: {
      kind: {
        value: kind,
        options: {
          wall: {
            limits: { bottom: BOTTOM },
            choices: {
              source: specimenChoice<Dimension>(
                source,
                MIRROR_BANDS.wall,
                MIRROR_UNITS,
                undefined,
                {
                  fixes: ["width", "height"],
                  choices: {
                    size: {
                      value: size,
                      options: Object.fromEntries(
                        Object.entries(MIRROR_SIZES.wall!).map(
                          ([name, figures]) => [name, { figures }],
                        ),
                      ),
                    },
                  },
                },
              ),
            },
          },
          cheval: {
            limits: {
              panel: authoredLimit("m", "The panel and its feet have a thickness."),
              foot: authoredLimit("m", "The feet have a height."),
            },
            choices: {
              source: specimenChoice<Dimension>(
                source,
                MIRROR_BANDS.cheval,
                MIRROR_UNITS,
              ),
            },
          },
        },
      },
    },
    constraints:
      kind === "wall"
        ? [
            {
              terms: { width: 1, frame: -2 },
              minimum: 0.001,
              reason: "The frame leaves a glass to look into.",
            },
            {
              terms: { height: 1, frame: -2 },
              minimum: 0.001,
              reason: "The frame leaves a glass to look into.",
            },
            {
              terms: { bottom: 1, frame: -1 },
              minimum: 0,
              reason: "The frame hangs above the floor.",
            },
          ]
        : [
            {
              terms: { width: 1, panel: -2 },
              minimum: 0,
              reason: "Both feet stand within the panel's width.",
            },
            {
              terms: { depth: 1, panel: -1 },
              minimum: 0,
              reason: "The feet reach before and behind the panel.",
            },
            {
              terms: { height: 1, foot: -1 },
              minimum: 0.001,
              reason: "The panel stands on its feet.",
            },
          ],
  };
  const mass = quantity<Dimension>("mass");
  const physics = { mass, material: "composite", acoustic: "glass" } as const;
  const out = { x: 0, y: 0, z: 1 } as const;
  if (kind === "wall") {
    const border = scaled(2, frame);
    return {
      type: "model",
      id: id ?? "mirror",
      location,
      draw,
      name: "wall mirror",
      parts: [
        {
          id: "frame",
          color: "#b9bec4",
          shape: { type: "box", width, height, depth: offset },
        },
      ],
      connections: [
        {
          parent: { part: null, offset: { y: difference(bottom, frame) } },
          child: { part: "frame", align: { y: "min", z: "min" } },
        },
      ],
      sites: [
        {
          id: "face",
          kind: "surface",
          at: { part: "frame", align: { z: "max" }, facing: { out } },
          width: difference(width, border),
          depth: difference(height, border),
        },
      ],
      physics,
    };
  }
  const wood: string = "#a9825a";
  const footing = { type: "box", width: panel, height: foot, depth } as const;
  const glass = difference(height, foot);
  return {
    type: "model",
    id: id ?? "mirror",
    location,
    draw,
    name: "standing mirror",
    parts: [
      {
        id: "panel",
        color: wood,
        shape: { type: "box", width, height: glass, depth: panel },
      },
      { id: "foot-left", color: wood, shape: footing },
      { id: "foot-right", color: wood, shape: footing },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: foot } },
        child: { part: "panel", align: { y: "min" } },
      },
      {
        parent: { part: "panel", align: { x: "max", y: "min" } },
        child: { part: "foot-left", align: { x: "max", y: "max" } },
      },
      {
        parent: { part: "panel", align: { x: "min", y: "min" } },
        child: { part: "foot-right", align: { x: "min", y: "max" } },
      },
    ],
    sites: [
      {
        id: "face",
        kind: "surface",
        at: { part: "panel", align: { z: "max" }, facing: { out } },
        width,
        depth: glass,
      },
    ],
    physics,
  };
}

const BOTTOM: IAutoMovieModelLimit<Dimension> = authoredLimit(
  "m",
  "The glass hangs above the floor.",
);
