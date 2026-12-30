import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeLoft,
} from "@automovie/interface";

import type { AutoMovieArchetypeHammock } from "../../models/props/household/AutoMovieArchetypeHammock";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { rodPart } from "../device-parts/rodPart";
import { HAMMOCK_BUILD } from "./HAMMOCK_BUILD";
import { HAMMOCK_COLORS } from "./HAMMOCK_COLORS";
import { HAMMOCK_UNITS } from "./HAMMOCK_UNITS";

type Dimension = AutoMovieArchetypeHammock.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Swing to either side where the author states none, degrees. */
const SWING: number = 60;
/**
 * The cloth's sections: their place along its length and their depth below the
 * bars, as shares of the length and of the sag. The places are estimated, and
 * the depths are those of a cable loaded evenly along its span, a parabola.
 */
const SECTIONS = [
  [-0.5, 0],
  [-0.25, 0.75],
  [0, 1],
  [0.25, 0.75],
  [0.5, 0],
] as const;

/** The two ends along `X`. */
const ENDS = [
  ["left", 1],
  ["right", -1],
] as const;

/**
 * A bed of cloth between two bars, roped to two posts. With a `laden` sag the channel
 * `load` lets the cloth and its `bed` down from the empty one's to it.
 */
export function createHammockArchetype(
  params: AutoMovieArchetypeHammock.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHammock.Affordance, Dimension> {
  const { location, id, laden, colors, build: made, ...sizes } = params;
  const build = { ...HAMMOCK_BUILD, ...made };
  const painted = { ...HAMMOCK_COLORS, ...colors };
  const swing = { dimension: "swing" } as const;
  const span = { dimension: "span" } as const;
  const anchorHeight = { dimension: "anchorHeight" } as const;
  const bedLength = { dimension: "bedLength" } as const;
  const bedWidth = { dimension: "bedWidth" } as const;
  const bedThickness = { dimension: "bedThickness" } as const;
  const barHeight = { dimension: "barHeight" } as const;
  const sag = { dimension: "sag" } as const;
  const post = scaled<Dimension>(0.5, { dimension: "postDiameter" });
  const bar = scaled<Dimension>(0.5, { dimension: "barDiameter" });
  const rope = scaled<Dimension>(0.5, { dimension: "ropeDiameter" });
  const halfWidth = scaled<Dimension>(0.5, bedWidth);
  const halfThickness = scaled<Dimension>(0.5, bedThickness);
  /** The cloth whose middle hangs this far below its bars. */
  const cloth = (
    low: Value,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeLoft, Dimension> => ({
    type: "loft",
    outer: SECTIONS.map(([along, depth]) => {
      const x = scaled<Dimension>(along, bedLength);
      const y = difference<Dimension>(barHeight, scaled(depth, low));
      const under = difference<Dimension>(y, halfThickness);
      const over = sum<Dimension>(y, halfThickness);
      const right = scaled<Dimension>(-1, halfWidth);
      return [
        { x, y: under, z: right },
        { x, y: under, z: halfWidth },
        { x, y: over, z: halfWidth },
        { x, y: over, z: right },
      ];
    }),
  });
  /** Its upper face in the middle. */
  const bed = (low: Value): Value =>
    sum(difference<Dimension>(barHeight, low), halfThickness);
  return {
    type: "model",
    location,
    id: id ?? "hammock",
    name: "hammock",
    draw: {
      family: "hammock",
      units: HAMMOCK_UNITS,
      seed,
      fixed: { ...sizes, swing: sizes.swing ?? SWING },
      limits: {
        ...authoredLimits<Dimension>(HAMMOCK_UNITS, {
        span: "The posts stand apart.",
        anchorHeight: "The ropes hang from above the ground.",
        postDiameter: "A post carries the load.",
        bedLength: "A body lies on the cloth.",
        bedWidth: "A body lies on the cloth.",
        bedThickness: "The cloth is quilted.",
        barHeight: "The bars hang above the ground.",
        sag: "The cloth hangs lower than its bars.",
        barDiameter: "A bar spreads the cloth.",
        ropeDiameter: "A rope carries the load.",
          mass: "The hammock weighs something.",
        }),
        swing: {
          required: true,
          minimum: 0,
          maximum: 90,
          open: "both",
          unit: "degrees",
          source: "The bed hangs below its anchors all the way.",
        },
      },
      // The first row divides the span and the second orders two heights.
      constraints: [
        {
          terms: { span: 1, bedLength: -1, postDiameter: -1 },
          minimum: 0,
          reason: "The ropes run between the bars and the posts.",
        },
        {
          terms: { anchorHeight: 1, barHeight: -1 },
          minimum: 0,
          reason: "The bars hang below the anchors.",
        },
      ],
    },
    relations: [{ type: "above", things: ["cloth", "leftBar", "rightBar"] }],
    parts: [
      ...ENDS.map(([side, sign]) =>
        rodPart<Dimension>(
          `${side}Post`,
          post,
          { x: scaled(scaled<never>(0.5, sign), span) },
          { x: scaled(scaled<never>(0.5, sign), span), y: anchorHeight },
          painted.post,
          false,
        ),
      ),
      ...ENDS.map(([side, sign]) =>
        rodPart<Dimension>(
          `${side}Bar`,
          bar,
          {
            x: scaled(scaled<never>(0.5, sign), bedLength),
            y: barHeight,
            z: scaled(-1, halfWidth),
          },
          { x: scaled(scaled<never>(0.5, sign), bedLength), y: barHeight, z: halfWidth },
          painted.bar,
          false,
        ),
      ),
      ...ENDS.flatMap(([side, sign]) =>
        build.ropes.map((across, index) =>
          rodPart<Dimension>(
            `${side}Rope${index + 1}`,
            rope,
            { x: scaled(scaled<never>(0.5, sign), span), y: anchorHeight },
            {
              x: scaled(scaled<never>(0.5, sign), bedLength),
              y: barHeight,
              z: scaled(across, halfWidth),
            },
            painted.rope,
            false,
          ),
        ),
      ),
      {
        id: "cloth",
        color: painted.cloth,
        surface: "fabric",
        density: build.cloth,
        shape: cloth(sag),
      },
    ],
    // Ropes meet each post's top centre and each spreader bar's axis, where the cloth also joins.
    fits: ENDS.flatMap(([side]) => {
      const ropes = build.ropes.map((_, index) => `${side}Rope${index + 1}`);
      return [
        {
          parts: [`${side}Post`, ...ropes],
          depth: { operator: "max" as const, left: post, right: rope },
        },
        {
          parts: [`${side}Bar`, "cloth", ...ropes],
          depth: {
            operator: "max" as const,
            left: bar,
            right: {
              operator: "max" as const,
              left: rope,
              right: halfThickness,
            },
          },
        },
      ];
    }),
    ...(laden === undefined
      ? {}
      : {
          formings: [
            {
              id: "lying",
              part: "cloth",
              by: { of: "load" },
              rows: [
                { at: 0 },
                {
                  at: 1,
                  shape: cloth(laden),
                  sites: [{ site: "top", at: { part: null, offset: { y: bed(laden) } } }],
                },
              ],
            },
          ],
          rig: {
            channels: [
              { id: "load", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
            ],
          },
        }),
    joints: [
      {
        id: "hanger",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: anchorHeight },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: swing,
        reverse: swing,
        carries: [
          "cloth",
          ...ENDS.flatMap(([side]) => [
            `${side}Bar`,
            ...build.ropes.map((_, index) => `${side}Rope${index + 1}`),
          ]),
        ],
      },
    ],
    sites: touching([
      {
        id: "top",
        at: {
          part: "cloth",
          offset: { y: bed(sag) },
        },
        width: scaled<Dimension>(0.5, bedLength),
        depth: bedWidth,
      },
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "wood",
    },
  };
}
