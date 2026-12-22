import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { scaled } from "../authored-measures/scaled";
import type { IQuadrupedProportionsChain } from "./IQuadrupedProportionsChain";
import type { QuadrupedProportionsLimbValues } from "./QuadrupedProportionsLimbValues";
import { QUADRUPED_SCAPULA_BONES } from "./QUADRUPED_SCAPULA_BONES";
import { QUADRUPED_SCAPULA_CENTRE } from "./QUADRUPED_SCAPULA_CENTRE";
import { QUADRUPED_SCAPULA_LENGTH } from "./QUADRUPED_SCAPULA_LENGTH";
import { QUADRUPED_SCAPULA_SLOPE } from "./QUADRUPED_SCAPULA_SLOPE";
import { soleQuadrupedLimb } from "./soleQuadrupedLimb";
import { measureQuadruped } from "./measureQuadruped";

type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>;
type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, string>;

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
  top: Readonly<Record<"x" | "z", IAutoMovieModelDeclaration.IBind<number, string>>>,
): readonly Part[] {
  const fore: boolean = limb === "leftFore" || limb === "rightFore";
  const side: "fore" | "hind" = fore ? "fore" : "hind";
  const chain: Readonly<IQuadrupedProportionsChain> | undefined =
    body.chains?.[side];
  const lengths: QuadrupedProportionsLimbValues | undefined = body.lengths[side];
  const angles: QuadrupedProportionsLimbValues | undefined = body.stance[side];
  const shares: QuadrupedProportionsLimbValues | undefined = body.mass?.[side];
  const bones = AutoMovieArchetypeQuadrupedBody.BONES[limb];
  const radii = [
    body.bones.upperLimb,
    body.bones.lowerLimb,
    body.bones.cannon,
    body.bones.pastern,
  ] as const;
  const look = { color: body.colors.coat, opacity: 0 } as const;
  const ofHeight = (share: number): number => share * withers;
  const bars: Part[] = bones.map(
    (
      bone: AutoMovieArchetypeQuadrupedBody.LimbBone,
      k: number,
    ): Part => {
      const joint: Anchor =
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
          radius: measureQuadruped(radii[k]!, withers),
          round: k < 3,
          from: joint,
          to:
            chain === undefined
              ? {
                  ...joint,
                  axes: "model",
                  turn: { x: -angles![k]! },
                  reach: {
                    y: -ofHeight(lengths![k]!),
                  },
                }
              : {
                  ...joint,
                  axes: "model",
                  reach: {
                    y: -chain.offsets[k]!.down,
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
    QUADRUPED_SCAPULA_LENGTH * (1 - QUADRUPED_SCAPULA_CENTRE),
  );
  const blade: Anchor = {
    part: bones[0],
    align: { y: "min" },
    axes: "model",
    offset: { x: scaled(-1, top.x) },
    turn: { x: -QUADRUPED_SCAPULA_SLOPE },
  };
  return [
    {
      ...look,
      id: QUADRUPED_SCAPULA_BONES[limb],
      shape: {
        type: "strut",
        radius: measureQuadruped(body.bones.upperLimb, withers),
        from: { ...blade, reach: { y: reach } },
        to: { ...blade, reach: { y: 0.5 * reach } },
      },
      ...(shares === undefined ? { density: 0 } : { share: 0 }),
    },
    ...bars,
  ];
}
