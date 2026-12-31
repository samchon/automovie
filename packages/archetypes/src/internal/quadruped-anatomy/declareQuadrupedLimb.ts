import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { MEASURE } from "../authored-measures/MEASURE";
import { scaled } from "../authored-measures/scaled";
import type { IQuadrupedProportionsChain } from "./IQuadrupedProportionsChain";
import { QUADRUPED_LIMB_PLACES } from "./QUADRUPED_LIMB_PLACES";
import type { QuadrupedProportionsLimbValues } from "./QuadrupedProportionsLimbValues";
import { measureQuadruped } from "./measureQuadruped";
import { soleQuadrupedLimb } from "./soleQuadrupedLimb";

/**
 * One limb: a bar for each of its four bones from its uppermost joint down, and
 * the shoulder blade of a limb that has one.
 *
 * Each bar above the digit ends round, as a joint's condyles do, and the digit
 * keeps its flat sole. The blade is drawn on the midline, from the point it
 * turns about halfway to the shoulder joint, so it stays inside the trunk in
 * any posture.
 *
 * One measure puts the soles of a pair on the floor: the height of the uppermost
 * joints, or, when the body states the limb as a source rig's chain below a joint of
 * a stated height, the one factor of its lengths. The left limb states it.
 *
 * @param top How far that joint lies to the left and ahead, metres.
 */
export function declareQuadrupedLimb(
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
  body: Readonly<AutoMovieArchetypeQuadrupedBody.IBody>,
  withers: number,
  top: Readonly<Record<"x" | "z", IAutoMovieModelDeclaration.IBind<number, string>>>,
): Limb {
  const { end: side, across, blade: scapulaId } = QUADRUPED_LIMB_PLACES[limb];
  const chain: Readonly<IQuadrupedProportionsChain> | undefined =
    body.chains?.[side];
  const lengths = body.lengths[side];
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
  const ofHeight = (share: IAutoMovieModelDeclaration.IExpression<string>) => MEASURE.times(share, withers);
  /** The measure that puts the soles of both limbs of this end on the floor. */
  const by: string = `${side}${chain === undefined ? "Height" : "Scale"}`;
  const slope: number = chain === undefined
    ? angles![3]
    : chain.offsets[3].ahead;
  // The right limb is the left one's mirror image, so the left one's sole decides for both.
  const floor: Pick<Limb, "unknowns" | "equations"> = across < 0
    ? { unknowns: [], equations: [] }
    : {
        unknowns: [
          chain === undefined
            ? { id: by, min: 0, max: MEASURE.times(2, withers), start: withers }
            : { id: by, min: 0.1, max: 10, start: 1 },
        ],
        equations: [
          {
            type: "on",
            of: soleQuadrupedLimb(bones[3], slope),
            plane: { part: null },
          },
        ],
      };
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
                axes: "model",
                moves: [{ by, slide: { x: 0, y: 1, z: 0 } }],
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
                  turn: { x: MEASURE.times(-1, angles![k]!) },
                  reach: {
                    y: MEASURE.times(-1, ofHeight(lengths![k]!)),
                  },
                }
              : {
                  ...joint,
                  axes: "model",
                  moves: [{
                    by,
                    slide: {
                      x: 0,
                      y: MEASURE.times(-1, chain.offsets[k]!.down),
                      z: chain.offsets[k]!.ahead,
                    },
                  }],
                },
        },
        ...(shares === undefined ? {} : { share: shares[k]! }),
        ...(k === 3 && body.foot !== undefined ? { surface: body.foot } : {}),
      };
    },
  );
  if (scapulaId === null) return { parts: bars, ...floor };

  // The blade beyond the point it turns about.
  const scapula = body.scapula ?? AutoMovieArchetypeQuadrupedBody.SCAPULA;
  const reach = ofHeight(MEASURE.times(scapula.length, MEASURE.less(1, scapula.centre)));
  const blade: Anchor = {
    part: bones[0],
    align: { y: "min" },
    axes: "model",
    offset: { x: scaled(-1, top.x) },
    turn: { x: MEASURE.times(-1, scapula.slope) },
  };
  return {
    parts: [
      {
        ...look,
        id: scapulaId,
        shape: {
          type: "strut",
          radius: measureQuadruped(body.bones.upperLimb, withers),
          from: { ...blade, reach: { y: reach } },
          to: { ...blade, reach: { y: MEASURE.times(0.5, reach) } },
        },
        ...(shares === undefined ? { density: 0 } : { share: 0 }),
      },
      ...bars,
    ],
    ...floor,
  };
}

/** The bars of a limb with the measure that stands it on the floor. */
type Limb = Required<
  Pick<IAutoMovieModelDeclaration, "parts" | "unknowns" | "equations">
>;

type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>;

type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, string>;
