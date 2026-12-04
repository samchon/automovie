import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanArmPrior, IAutoMovieHumanHandDigit, IAutoMovieHumanHandFinger, IAutoMovieHumanHandForm, IAutoMovieHumanHandJoints, IAutoMovieHumanHandScales, IAutoMovieHumanHandWrist } from "@automovie/interface";
import { AutoMovieHumanArmPrior } from "../../../generation/AutoMovieHumanArmPrior";
import { AutoMovieHumanFingerBones } from "../../../generation/AutoMovieHumanFingerBones";
import { AutoMovieHumanHandJoints } from "../../../generation/AutoMovieHumanHandJoints";
import { AutoMovieHumanHandMap } from "../../../generation/AutoMovieHumanHandMap";
import { AutoMovieHumanThumbBones } from "../../../generation/AutoMovieHumanThumbBones";

export function digitsOf(
  hand: IAutoMovieHumanHandForm,
  measures: IAutoMovieHumanHandScales,
  law: IAutoMovieHumanHandWrist,
  joints: IAutoMovieHumanHandJoints,
): IAutoMovieHumanHandFinger[] {
  const prior: IAutoMovieHumanArmPrior.IHandPrior =
    AutoMovieHumanArmPrior.PRIOR.hand;
  function map(q: readonly [number, number, number]): Vec3 {
    return AutoMovieHumanHandMap.handPoint(q, measures, law.wrist);
  }
  const reach3: number =
    measures.length -
    AutoMovieHumanHandJoints.STYLION -
    AutoMovieEngineSolidVector.norm(
      AutoMovieEngineSolidVector.sub(joints.mcps[2]!, law.crease),
    );
  const crests: Vec3[] = hand.crests.map((c: Vec3): Vec3 => map(c));
  function own(
    i: number,
    external: (web: number) => number,
  ): IAutoMovieHumanHandFinger {
    return AutoMovieHumanFingerBones.of(
      hand.digits[i]!,
      i,
      joints.mcps[i]!,
      joints.frame!,
      WEBS[i - 1]!.map((k: number): Vec3 => crests[k]!),
      external,
      map,
      measures,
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
        ? AutoMovieHumanThumbBones.of(d, joints, measures, map)
        : i === 2
          ? middle
          : own(i, (): number => middle.external * prior.external[i - 1]!),
  );
}

/*
 * Each finger's webs, as indices of the form's crests from the index side, index to little.
 */
const WEBS: readonly (readonly number[])[] = [[0], [0, 1], [1, 2], [2]];

type Vec3 = AutoMovieVector3Tuple;
