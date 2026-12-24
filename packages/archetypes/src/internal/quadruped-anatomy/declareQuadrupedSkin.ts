import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelShapeSkin,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { difference } from "../authored-measures/difference";
import type { IDeclareQuadrupedBodyProps } from "./IDeclareQuadrupedBodyProps";
import { QUADRUPED_BARREL_LATITUDES } from "./QUADRUPED_BARREL_LATITUDES";
import { QUADRUPED_BARREL_SIDES } from "./QUADRUPED_BARREL_SIDES";
import { QUADRUPED_SCAPULA_BONES } from "./QUADRUPED_SCAPULA_BONES";
import { QUADRUPED_SKIN_SIDES } from "./QUADRUPED_SKIN_SIDES";
import { declareQuadrupedFrame } from "./declareQuadrupedFrame";
import { measureQuadruped } from "./measureQuadruped";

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
  section: torso,
}: Pick<IDeclareQuadrupedBodyProps, "body" | "withers" | "section">): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, string> {
  const ofHeight = (share: number): number => share * withers;
  const { trunk } = declareQuadrupedFrame({ body, withers, section: torso });
  const rump =
    body.croup?.depth ??
    difference(difference(ofHeight(body.buttock), trunk), torso.along);
  const neck = measureQuadruped(body.neck.radius, withers);
  const nape = measureQuadruped(body.neck.blend ?? body.neck.radius, withers);
  const radii = [
    measureQuadruped(body.bones.upperLimb, withers),
    measureQuadruped(body.bones.lowerLimb, withers),
    measureQuadruped(body.bones.cannon, withers),
    measureQuadruped(body.bones.pastern, withers),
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
              reach: { operator: "*", left: body.croupBlend ?? CROUP_BLEND, right: rump },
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
          ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeSkin.IChain, string> => {
            const fore: boolean = limb === "leftFore" || limb === "rightFore";
            return {
              type: "chain",
              sides: QUADRUPED_SKIN_SIDES,
              bars: AutoMovieArchetypeQuadrupedBody.BONES[limb].map(
                (
                  part: AutoMovieArchetypeQuadrupedBody.LimbBone,
                  k: number,
                ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeSkin.IBar, string> => ({
                  part,
                  across: radii[k]!,
                  along: radii[k]!,
                }),
              ),
              // Each joint takes the thicker bar's section and blends over
              // the thinner one's half-width.
              joints: ([0, 1, 2] as const).map((index) => {
                const left = radii[index];
                const right = radii[index + 1]!;
                const radius = { operator: "max", left, right } as const;
                return {
                  across: radius,
                  along: radius,
                  reach: { operator: "min", left, right } as const,
                  steps: STEPS,
                };
              }),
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
 * torso's coat passes from them to the trunk where the body states none;
 * authored, since that run is shorter than the barrel's radius.
 */
const CROUP_BLEND: number = 0.4;
