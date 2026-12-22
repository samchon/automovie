import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMyriapod } from "../../models/animals/wildlife/AutoMovieArchetypeMyriapod";
import { declareJointedLegs } from "../jointed-legs/declareJointedLegs";
import { mirrorLegs } from "../jointed-legs/mirrorLegs";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { rodPart } from "../device-parts/rodPart";
import { scaled } from "../authored-measures/scaled";
import { MYRIAPOD_UNITS } from "./MYRIAPOD_UNITS";

type Dimension = AutoMovieArchetypeMyriapod.Dimension;

/** Authored number of body segments, the head's included. */
const SEGMENTS: number = 12;

/** Authored bend of each hinge to either side, degrees. */
const BEND: number = 60;

/** Authored body radius and height, in segments. */
const BODY = { radius: 0.34, height: 0.62 } as const;

const SHELL: string = "#7a3b1e";
const LIMB: string = "#c98a3c";

/** A chain of round segments, all but the first on a pair of jointed legs. */
export function createMyriapodArchetype(
  params: AutoMovieArchetypeMyriapod.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeMyriapod.Affordance, Dimension> {
  const { location, id, ...fixed } = params;
  const length = { dimension: "length" } as const;
  const step = {
    operator: "/",
    left: length,
    right: SEGMENTS,
  } as const;
  const share = (factor: number) => scaled<Dimension>(factor, step);
  const legs = declareJointedLegs<Dimension>(
    mirrorLegs(
      "Leg",
      Array.from({ length: SEGMENTS - 1 }, (_, index) => {
        const back = index + 1;
        return [
          [0.28, 0.58, -(back + 0.45)],
          [0.85, 0.8, -(back + 0.55)],
          [1.35, 0, -(back + 0.8)],
        ] as const;
      }),
      Array.from({ length: SEGMENTS - 1 }, (_, index) => `segment${index + 2}`),
    ),
    step,
    share(0.07),
    LIMB,
  );
  return {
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
    parts: [
      ...Array.from({ length: SEGMENTS }, (_, index) =>
        rodPart<Dimension>(
          `body${index + 1}`,
          share(BODY.radius),
          { y: share(BODY.height), z: share(-(index + BODY.radius)) },
          { y: share(BODY.height), z: share(-(index + 1 - BODY.radius)) },
          SHELL,
          true,
        ),
      ),
      ...(
        [
          ["left", 1],
          ["right", -1],
        ] as const
      ).map(([side, x]) =>
        rodPart<Dimension>(
          `${side}Feeler`,
          share(0.04),
          { x: share(0.15 * x), y: share(0.7), z: share(-0.2) },
          { x: share(0.9 * x), y: share(0.9), z: share(1.4) },
          LIMB,
          true,
        ),
      ),
      ...legs.parts,
    ],
    joints: [
      ...Array.from(
        { length: SEGMENTS - 1 },
        (_, index) =>
          ({
            id: `segment${index + 2}`,
            kind: "hinge",
            at: {
              part: null,
              offset: { y: share(BODY.height), z: share(-(index + 1)) },
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 0, y: 0, z: -1 },
              },
            },
            travel: BEND,
            reverse: BEND,
            carries: [`body${index + 2}`],
            rides: index === 0 ? null : (`segment${index + 1}` as const),
          }) as const,
      ),
      ...legs.joints,
    ],
    entity: { effectors: legs.effectors },
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
}
