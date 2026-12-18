import { AutoMovieCoreModelCompiler } from "@automovie/core";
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
import { scaleQuadrupedMeasure } from "./scaleQuadrupedMeasure";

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
    across: scaleQuadrupedMeasure(body.section.across, girth),
    along: scaleQuadrupedMeasure(body.section.along, girth),
  } as const;
  const ofHeight = (share: number): number =>
    scaleQuadrupedMeasure(share, withers);
  // The croup's own depth, or else the run of the hindquarters' axis behind the
  // hip joints, which follows from the lengths as the body states it.
  const rump: number =
    body.croup === undefined
      ? AutoMovieCoreModelCompiler.derive(
          {
            terms: [
              { factor: 1, powers: { withers: 1, buttock: 1 } },
              { factor: -1, powers: { withers: 1, trunk: 1 } },
              { factor: -1, powers: { along: 1 } },
            ],
          },
          {
            withers,
            buttock: body.buttock,
            trunk: body.lengths.trunk,
            along: torso.along,
          },
        )
      : ofHeight(body.croup.depth);
  const neck: number = ofHeight(body.neck.radius);
  const nape: number = ofHeight(body.neck.blend ?? body.neck.radius);
  const radii = [
    ofHeight(body.bones.upperLimb),
    ofHeight(body.bones.lowerLimb),
    ofHeight(body.bones.cannon),
    ofHeight(body.bones.pastern),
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
          start: body.croup === undefined ? torso.along : rump,
          end: torso.along,
          bars: [
            { part: "hindquarters", ...torso },
            { part: "trunk", ...torso },
          ],
          joints: [
            {
              ...torso,
              reach: scaleQuadrupedMeasure(rump, CROUP_BLEND),
              steps: STEPS,
            },
          ],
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
              // Each joint takes the thicker bar's section and blends over
              // the thinner one's half-width.
              joints: [{ steps: STEPS }, { steps: STEPS }, { steps: STEPS }],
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
