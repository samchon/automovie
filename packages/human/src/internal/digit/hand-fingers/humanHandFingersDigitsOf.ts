import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandDigit,
  IAutoMovieHumanHandFinger,
  IAutoMovieHumanHandForm,
  IAutoMovieHumanHandJoints,
  IAutoMovieHumanHandScales,
  IAutoMovieHumanHandWrist,
} from "@automovie/interface";

import { HUMAN_ARM_BONES_STYLION_WRIST } from "../../arm/arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";
import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import type { IHumanHandTerminals } from "../../hand/hand-construction/IHumanHandTerminals";
import { humanHandMapHandPoint } from "../../hand/hand-map/humanHandMapHandPoint";
import { humanFingerBonesOf } from "../finger-bones/humanFingerBonesOf";
import { humanThumbBonesOf } from "../thumb-bones/humanThumbBonesOf";

/**
 * Every digit on its bones for a hand's scales and joints, thumb first.
 *
 * The middle finger's tip stands the hand length from stylion once the hand
 * is straight, so its web-to-tip length is what the hand length leaves past
 * its web; the other fingers run their measured share of that length
 * (`AutoMovieHumanArmPrior.PRIOR.hand.external`, Buryanov and Kotiuk 2010)
 * past their own webs; the thumb runs the thumb length from its MCP.
 */
export function humanHandFingersDigitsOf(
  hand: IAutoMovieHumanHandForm,
  measures: IAutoMovieHumanHandScales,
  law: IAutoMovieHumanHandWrist,
  joints: IAutoMovieHumanHandJoints,
  terminals?: IHumanHandTerminals,
): IAutoMovieHumanHandFinger[] {
  const prior: IAutoMovieHumanArmPrior.IHandPrior =
    HUMAN_ARM_PRIOR_PRIOR.hand;
  function map(q: readonly [number, number, number]): Vec3 {
    return humanHandMapHandPoint(q, measures, law.wrist);
  }
  const reach3: number =
    measures.length -
    HUMAN_ARM_BONES_STYLION_WRIST -
    AutoMovieCoreSolidVector.norm(
      AutoMovieCoreSolidVector.sub(joints.mcps[2]!, law.crease),
    );
  const crests: Vec3[] = hand.crests.map((c: Vec3): Vec3 => map(c));
  function own(
    i: number,
    external: (web: number) => number,
  ): IAutoMovieHumanHandFinger {
    return humanFingerBonesOf(
      hand.digits[i]!,
      i,
      joints.mcps[i]!,
      joints.frame!,
      WEBS[i - 1]!.map((k: number): Vec3 => crests[k]!),
      external,
      map,
      measures,
      terminals,
    );
  }

  // The middle finger first: the others are measured against its length.
  const middle: IAutoMovieHumanHandFinger = own(
    2,
    (web: number): number => reach3 - web,
  );
  return hand.digits.map(
    (d: IAutoMovieHumanHandDigit, i: number): IAutoMovieHumanHandFinger =>
      i === 0
        ? humanThumbBonesOf(d, joints, measures, map, terminals)
        : i === 2
          ? middle
          : own(i, (): number => middle.external * prior.external[i - 1]!),
  );
}

/**
 * Each finger's webs, as indices of the form's crests from the index side, index to little.
 */
const WEBS: readonly (readonly number[])[] = [[0], [0, 1], [1, 2], [2]];

type Vec3 = AutoMovieVector3Tuple;
