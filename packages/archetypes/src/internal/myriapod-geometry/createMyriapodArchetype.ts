import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMyriapod } from "../../models/animals/wildlife/AutoMovieArchetypeMyriapod";
import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { scaled } from "../authored-measures/scaled";
import { roundSection } from "../container-geometry/roundSection";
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
  // The rounded ends extend one radius past the two shaft ends.
  const radius = scaled(made.radius, segment);
  const shoulder = scaled(0.25, segment);
  const form = Sketch.loft([
    Sketch.section(scaled(-0.5, segment), [{ point: [0, 0] }]),
    roundSection(scaled(-1, shoulder), scaled(Math.SQRT1_2, radius)),
    roundSection<AutoMovieArchetypeMyriapod.Dimension>(0, radius),
    roundSection(shoulder, scaled(Math.SQRT1_2, radius)),
    Sketch.section(scaled(0.5, segment), [{ point: [0, 0] }]),
  ]);
  return AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: Array.from({ length: made.segments }, (_, index) => ({
      part: `body${index + 1}`, form,
    })),
  });
}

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
