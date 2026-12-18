import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedProportionsChain } from "./IQuadrupedProportionsChain";
import type { QuadrupedProportionsLimbValues } from "./QuadrupedProportionsLimbValues";
import { QUADRUPED_SCAPULA_BONES } from "./QUADRUPED_SCAPULA_BONES";
import { QUADRUPED_SCAPULA_CENTRE } from "./QUADRUPED_SCAPULA_CENTRE";
import { QUADRUPED_SCAPULA_LENGTH } from "./QUADRUPED_SCAPULA_LENGTH";
import { QUADRUPED_SCAPULA_SLOPE } from "./QUADRUPED_SCAPULA_SLOPE";
import { scaleQuadrupedMeasure } from "./scaleQuadrupedMeasure";
import { soleQuadrupedLimb } from "./soleQuadrupedLimb";
import { sumQuadrupedMeasures } from "./sumQuadrupedMeasures";

/**
 * One limb: a bar for each of its four bones from its uppermost joint down, and
 * a fore limb's shoulder blade.
 *
 * Each bar above the digit ends round, as a joint's condyles do, and the digit
 * keeps its flat sole. The blade is drawn on the midline, from the point it
 * turns about halfway to the shoulder joint, so it stays inside the trunk in
 * any posture.
 *
 * The uppermost joint stands at the height that puts the sole on the floor, or
 * at its stated height when the body states the limb as a source rig's chain,
 * whose one scale then puts the sole on the floor.
 *
 * @param top How far that joint lies to the left and ahead, metres.
 */
export function declareQuadrupedLimb(
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
  body: Readonly<AutoMovieArchetypeQuadrupedBody.IBody>,
  withers: number,
  top: Readonly<{ x: number; z: number }>,
): readonly IAutoMovieModelElement[] {
  const fore: boolean = limb === "leftFore" || limb === "rightFore";
  const side: "fore" | "hind" = fore ? "fore" : "hind";
  const chain: Readonly<IQuadrupedProportionsChain> | undefined =
    body.chains?.[side];
  const lengths: QuadrupedProportionsLimbValues | undefined = body.lengths[side];
  const angles: QuadrupedProportionsLimbValues | undefined = body.stance[side];
  const shares: QuadrupedProportionsLimbValues | undefined = body.mass?.[side];
  const bones = AutoMovieArchetypeQuadrupedBody.BONES[limb];
  const radii: QuadrupedProportionsLimbValues = [
    body.bones.upperLimb,
    body.bones.lowerLimb,
    body.bones.cannon,
    body.bones.pastern,
  ];
  const look = { color: body.colors.coat, opacity: 0 } as const;
  const ofHeight = (share: number): number =>
    scaleQuadrupedMeasure(share, withers);
  const bars: IAutoMovieModelElement[] = bones.map(
    (
      bone: AutoMovieArchetypeQuadrupedBody.LimbBone,
      k: number,
    ): IAutoMovieModelElement => {
      const joint: IAutoMovieModelAnchor =
        k === 0
          ? chain === undefined
            ? {
                part: null,
                offset: top,
                stands: soleQuadrupedLimb(bones[3], angles![3]),
              }
            : {
                part: null,
                offset: { ...top, y: ofHeight(chain.joint) },
              }
          : { part: bones[k - 1]!, align: { y: "max" } };
      return {
        ...look,
        id: bone,
        shape: {
          type: "strut",
          radius: ofHeight(radii[k]!),
          round: k < 3,
          from: joint,
          to:
            chain === undefined
              ? {
                  ...joint,
                  axes: "model",
                  turn: { x: scaleQuadrupedMeasure(angles![k]!, -1) },
                  reach: {
                    y: scaleQuadrupedMeasure(ofHeight(lengths![k]!), -1),
                  },
                }
              : {
                  ...joint,
                  axes: "model",
                  reach: {
                    y: scaleQuadrupedMeasure(chain.offsets[k]!.down, -1),
                    z: chain.offsets[k]!.ahead,
                  },
                },
          ...(chain !== undefined && k === 0
            ? { scale: { chain: bones, floor: true } as const }
            : {}),
        },
        ...(shares === undefined ? {} : { share: shares[k]! }),
        ...(k === 3 && body.foot !== undefined ? { surface: body.foot } : {}),
      };
    },
  );
  if (limb !== "leftFore" && limb !== "rightFore") return bars;

  // The blade beyond the point it turns about.
  const reach: number = ofHeight(
    scaleQuadrupedMeasure(
      QUADRUPED_SCAPULA_LENGTH,
      sumQuadrupedMeasures([1, 1], [-1, QUADRUPED_SCAPULA_CENTRE]),
    ),
  );
  const blade: IAutoMovieModelAnchor = {
    part: bones[0],
    align: { y: "min" },
    axes: "model",
    offset: { x: scaleQuadrupedMeasure(top.x, -1) },
    turn: { x: -QUADRUPED_SCAPULA_SLOPE },
  };
  return [
    {
      ...look,
      id: QUADRUPED_SCAPULA_BONES[limb],
      shape: {
        type: "strut",
        radius: ofHeight(body.bones.upperLimb),
        from: { ...blade, reach: { y: reach } },
        to: { ...blade, reach: { y: scaleQuadrupedMeasure(reach, 0.5) } },
      },
      ...(shares === undefined ? { density: 0 } : { share: 0 }),
    },
    ...bars,
  ];
}
