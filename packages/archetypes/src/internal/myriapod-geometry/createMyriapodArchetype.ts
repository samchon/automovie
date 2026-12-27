import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMyriapod } from "../../models/animals/wildlife/AutoMovieArchetypeMyriapod";
import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { scaled } from "../authored-measures/scaled";
import type { IJointedBuild } from "../jointed-legs/IJointedBuild";
import { declareJointedBuild } from "../jointed-legs/declareJointedBuild";
import { MYRIAPOD_BUILD } from "./MYRIAPOD_BUILD";
import { MYRIAPOD_COLORS } from "./MYRIAPOD_COLORS";
import { MYRIAPOD_UNITS } from "./MYRIAPOD_UNITS";

/** A chain of round segments, all but the first ones on a pair of jointed legs. */
export function createMyriapodArchetype(
  params: AutoMovieArchetypeMyriapod.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMyriapod.Affordance,
  AutoMovieArchetypeMyriapod.Dimension
> {
  const { location, id, build, colors, detail, ...fixed } = params;
  const made = { ...MYRIAPOD_BUILD, ...build };
  const segment = {
    operator: "/",
    left: { dimension: "length" },
    right: made.segments,
  } as const;
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeMyriapod.Affordance, AutoMovieArchetypeMyriapod.Dimension> = {
    type: "model",
    location,
    id: id ?? "myriapod",
    name: "myriapod",
    draw: {
      family: "myriapod",
      units: MYRIAPOD_UNITS,
      seed,
      fixed,
      limits: authoredLimits(MYRIAPOD_UNITS, {
        length: "The body is long.",
        mass: "The animal weighs something.",
      }),
    },
    ...declareJointedBuild<
      AutoMovieArchetypeMyriapod.Dimension,
      AutoMovieArchetypeMyriapod.Affordance
    >(segmented(made), segment, { ...MYRIAPOD_COLORS, ...colors }),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
  if (detail !== "high") return model;
  // Along a segment, local +Y runs aft and local +Z up.
  const form = Sketch.loft<AutoMovieArchetypeMyriapod.Dimension>(
    PLATE_RUN.map(({ at, share }) =>
      Sketch.section(
        scaled(at, segment),
        PLATE_SECTION.map(({ across, up, corner }) => ({
          point: [
            scaled(across * share * made.radius, segment),
            scaled(up * share * made.radius, segment),
          ] as const,
          ...(corner ? { corner } : {}),
        })),
      ),
    ),
  );
  return AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: Array.from({ length: made.segments }, (_, index) => ({
      part: `body${index + 1}`,
      form,
    })),
  });
}

/**
 * Across a segment, in shares of its radius: a low back plate over a softer
 * belly, with an edge where they meet above the legs. A design choice.
 */
const PLATE_SECTION: readonly {
  readonly across: number;
  readonly up: number;
  readonly corner?: true;
}[] = [
  { across: 1, up: -0.05, corner: true },
  { across: 0.72, up: 0.52 },
  { across: 0, up: 0.74 },
  { across: -0.72, up: 0.52 },
  { across: -1, up: -0.05, corner: true },
  { across: -0.66, up: -0.72 },
  { across: 0, up: -0.86 },
  { across: 0.66, up: -0.72 },
];

/**
 * Size of that section along a segment, in shares of the segment's length from
 * its middle. The plate narrows to both joints, more to the front. A design choice.
 */
const PLATE_RUN: readonly { readonly at: number; readonly share: number }[] = [
  { at: -0.5, share: 0.6 },
  { at: -0.25, share: 0.93 },
  { at: 0, share: 1 },
  { at: 0.25, share: 0.98 },
  { at: 0.5, share: 0.7 },
];

/** The body repeated segment by segment, in segment lengths. */
function segmented(
  build: AutoMovieArchetypeMyriapod.IBuild,
): IJointedBuild<AutoMovieArchetypeMyriapod.Colored> {
  const { segments, legless, radius, height, bend } = build;
  const rides = (index: number) =>
    index === 0 ? undefined : `segment${index + 1}`;
  return {
    bodies: Array.from({ length: segments }, (_, index) => ({
      id: `body${index + 1}`,
      color: "body" as const,
      rides: rides(Math.max(0, index - 1)),
      shape: {
        type: "rod" as const,
        radius,
        from: [0, height, -(index + radius)] as const,
        to: [0, height, -(index + 1 - radius)] as const,
      },
      joint:
        index === 0
          ? undefined
          : {
              type: "hinge" as const,
              id: `segment${index + 1}`,
              at: [0, height, -index] as const,
              axis: [0, 1, 0] as const,
              along: [0, 0, -1] as const,
              travel: bend,
              reverse: bend,
            },
    })),
    limbs: [
      {
        id: "Feeler",
        paired: true,
        color: "limbs" as const,
        points: build.feeler,
        radius: build.feelerRadius,
        joints: build.feelerJoints,
        // A feeler of one bone keeps the plain name.
        bones: build.feeler.length === 2 ? [""] : undefined,
        foot: false,
      },
      ...Array.from({ length: segments - legless }, (_, index) => ({
        id: `Leg${index + 1}`,
        paired: true,
        color: "limbs" as const,
        rides: rides(index + legless),
        points: build.leg.map(
          ([x, y, z]) => [x, y, z - (index + legless)] as const,
        ),
        radius: build.legRadius,
        joints: build.legJoints,
        foot: true,
      })),
    ],
  };
}
