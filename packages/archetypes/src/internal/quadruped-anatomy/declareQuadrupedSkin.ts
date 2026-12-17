import type {
  IAutoMovieModelElement,
  IAutoMovieModelShapeSkin,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IDeclareQuadrupedBodyProps } from "./IDeclareQuadrupedBodyProps";
import { QUADRUPED_BARREL_LATITUDES } from "./QUADRUPED_BARREL_LATITUDES";
import { QUADRUPED_BARREL_SIDES } from "./QUADRUPED_BARREL_SIDES";
import { QUADRUPED_SCAPULA_BONES } from "./QUADRUPED_SCAPULA_BONES";
import { QUADRUPED_SKIN_SIDES } from "./QUADRUPED_SKIN_SIDES";

/**
 * The coat over the torso, the neck and the limbs, whose bars it hides.
 *
 * The torso runs from the rounded rump to the rounded breast, the neck from
 * inside the trunk into the head, and each limb from inside the body it hangs
 * from down to its flat sole. The head, the withers, the face and the tail show
 * their own surfaces.
 */
export function declareQuadrupedSkin({
  body,
  withers,
  girth,
}: Pick<
  IDeclareQuadrupedBodyProps,
  "body" | "withers" | "girth"
>): IAutoMovieModelElement {
  const torso = {
    across: body.section.across * girth,
    along: body.section.along * girth,
  } as const;
  const rump: number =
    body.croup === undefined
      ? (body.buttock - body.lengths.trunk) * withers - torso.along
      : body.croup.depth * withers;
  const neck: number = body.neck.radius * withers;
  const nape: number = (body.neck.blend ?? body.neck.radius) * withers;
  const radii = [
    body.bones.upperLimb * withers,
    body.bones.lowerLimb * withers,
    body.bones.cannon * withers,
    body.bones.pastern * withers,
  ] as const;
  return {
    id: "skin",
    color: body.colors.coat,
    shape: {
      type: "skin",
      tubes: [
        {
          type: "chain",
          sides: QUADRUPED_BARREL_SIDES,
          latitudes: QUADRUPED_BARREL_LATITUDES,
          start:
            body.croup === undefined ? torso.along : body.croup.depth * withers,
          end: torso.along,
          bars: [
            { part: "hindquarters", ...torso },
            { part: "trunk", ...torso },
          ],
          joints: [{ ...torso, reach: CROUP_BLEND * rump, steps: STEPS }],
        },
        {
          type: "chain",
          sides: QUADRUPED_SKIN_SIDES,
          latitudes: QUADRUPED_BARREL_LATITUDES,
          start: neck,
          bars: [{ part: "neck", across: neck, along: neck }],
          before: { part: "trunk", reach: nape, steps: STEPS },
          after: { part: "head", reach: nape, steps: STEPS },
        },
        ...AutoMovieArchetypeQuadrupedBody.LIMBS.map(
          (
            limb: AutoMovieArchetypeQuadrupedBody.Limb,
          ): IAutoMovieModelShapeSkin.IChain => {
            const fore: boolean = limb === "leftFore" || limb === "rightFore";
            return {
              type: "chain",
              sides: QUADRUPED_SKIN_SIDES,
              bars: AutoMovieArchetypeQuadrupedBody.BONES[limb].map(
                (
                  part: AutoMovieArchetypeQuadrupedBody.LimbBone,
                  k: number,
                ): IAutoMovieModelShapeSkin.IBar => ({
                  part,
                  across: radii[k]!,
                  along: radii[k]!,
                }),
              ),
              joints: [0, 1, 2].map(
                (k: number): IAutoMovieModelShapeSkin.IJoint => {
                  const wide: number = Math.max(radii[k]!, radii[k + 1]!);
                  return {
                    across: wide,
                    along: wide,
                    reach: Math.min(radii[k]!, radii[k + 1]!),
                    steps: STEPS,
                  };
                },
              ),
              before: {
                part:
                  limb === "leftFore" || limb === "rightFore"
                    ? QUADRUPED_SCAPULA_BONES[limb]
                    : "hindquarters",
                reach: radii[0],
                steps: STEPS,
                within: {
                  part: fore ? "trunk" : "hindquarters",
                  depth: radii[0],
                },
              },
            };
          },
        ),
      ],
    },
  };
}

/** Sections from a joint to either end of its blend. */
const STEPS: number = 2;

/**
 * The share of the hindquarters' run behind the hip joints over which the
 * torso's coat passes from them to the trunk; authored, since that run is
 * shorter than the barrel's radius.
 */
const CROUP_BLEND: number = 0.4;
