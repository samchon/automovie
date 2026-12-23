import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHammock } from "../../models/props/household/AutoMovieArchetypeHammock";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { rodPart } from "../device-parts/rodPart";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { HAMMOCK_UNITS } from "./HAMMOCK_UNITS";

type Dimension = AutoMovieArchetypeHammock.Dimension;

/** Authored swing to either side, degrees. */
const SWING: number = 60;

/**
 * The cloth's sections: their place along its length and their depth below the
 * bars, as authored shares of the length and of the sag.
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

/** Where a rope meets its bar, in half widths of the bed. */
const ROPES: readonly number[] = [-1, 0, 1];

/** A bed of cloth between two bars, roped to two posts. */
export function createHammockArchetype(
  params: AutoMovieArchetypeHammock.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHammock.Affordance, Dimension> {
  const { location, id, ...fixed } = params;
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
  return {
    type: "model",
    location,
    id: id ?? "hammock",
    name: "hammock",
    draw: {
      family: "hammock",
      units: HAMMOCK_UNITS,
      seed,
      fixed,
      limits: authoredLimits(HAMMOCK_UNITS, {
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
      // @todo The first and the last row are clearances of this one model. They
      // go when the compiler can hold declared parts clear of one another and of
      // the ground over a joint's travel; that relation then takes their place.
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
        {
          terms: { barHeight: 1, sag: -1, bedThickness: -1 },
          minimum: 0,
          reason: "The cloth hangs clear of the ground.",
        },
      ],
    },
    parts: [
      ...ENDS.map(([side, sign]) =>
        rodPart<Dimension>(
          `${side}Post`,
          post,
          { x: scaled(0.5 * sign, span) },
          { x: scaled(0.5 * sign, span), y: anchorHeight },
          "#7a5a3a",
          false,
        ),
      ),
      ...ENDS.map(([side, sign]) =>
        rodPart<Dimension>(
          `${side}Bar`,
          bar,
          {
            x: scaled(0.5 * sign, bedLength),
            y: barHeight,
            z: scaled(-1, halfWidth),
          },
          { x: scaled(0.5 * sign, bedLength), y: barHeight, z: halfWidth },
          "#a9784a",
          false,
        ),
      ),
      ...ENDS.flatMap(([side, sign]) =>
        ROPES.map((across, index) =>
          rodPart<Dimension>(
            `${side}Rope${index + 1}`,
            rope,
            { x: scaled(0.5 * sign, span), y: anchorHeight },
            {
              x: scaled(0.5 * sign, bedLength),
              y: barHeight,
              z: scaled(across, halfWidth),
            },
            "#d8cbb0",
            false,
          ),
        ),
      ),
      {
        id: "cloth",
        color: "#3f7f8c",
        surface: "fabric",
        // Authored, against the other parts: cloth beside its cords and bars.
        density: 0.5,
        shape: {
          type: "loft",
          outer: SECTIONS.map(([along, depth]) => {
            const x = scaled<Dimension>(along, bedLength);
            const y = difference<Dimension>(barHeight, scaled(depth, sag));
            const low = difference<Dimension>(y, halfThickness);
            const high = sum<Dimension>(y, halfThickness);
            const right = scaled<Dimension>(-1, halfWidth);
            return [
              { x, y: low, z: right },
              { x, y: low, z: halfWidth },
              { x, y: high, z: halfWidth },
              { x, y: high, z: right },
            ];
          }),
        },
      },
    ],
    joints: [
      {
        id: "hanger",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: anchorHeight },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: SWING,
        reverse: SWING,
        carries: [
          "cloth",
          ...ENDS.flatMap(([side]) => [
            `${side}Bar`,
            ...ROPES.map((_, index) => `${side}Rope${index + 1}`),
          ]),
        ],
      },
    ],
    sites: [
      {
        id: "bed",
        kind: "surface",
        direction: "normal",
        at: {
          part: "cloth",
          offset: {
            y: sum<Dimension>(
              difference<Dimension>(barHeight, sag),
              halfThickness,
            ),
          },
        },
        width: scaled<Dimension>(0.5, bedLength),
        depth: bedWidth,
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "wood",
    },
  };
}
