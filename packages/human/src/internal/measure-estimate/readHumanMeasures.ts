import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieHumanSex,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanHeadAnatomy,
  IAutoMovieHumanInput,
} from "@automovie/interface";

import { HUMAN_SHOULDER_DATUM_FORWARD } from "../arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD";
import { HUMAN_BODY_RELATIONS } from "../body-anatomy/body-anatomy/HUMAN_BODY_RELATIONS";
import { HUMAN_MEASURE_TABLE } from "./HUMAN_MEASURE_TABLE";
import type { HumanMeasureName } from "./HumanMeasureName";
import { estimateHumanMeasures } from "./estimateHumanMeasures";

/**
 * The known measures of a person under the names of the joint distribution. A value that
 * can be no measure tells nothing.
 *
 * The distribution knows one side, so a hand or a foot enters as the mean of the two, or
 * as the one that was measured. An arm or a leg enters so where the body
 * states no such measure. Each side keeps its own measures where a body is built.
 *
 * The width over the shoulders was surveyed with no other measure of them. Where no
 * biacromial breadth is stated, it enters as the breadth whose shoulder-to-cervicale-to-shoulder
 * chord (ISO 8559-1 5.4.3) equals the stated across-back shoulder width under the joint
 * distribution's own acromial and cervicale heights.
 *
 * A palm enters only where no hand length was taken. Beside one it says how the hand is
 * divided, which tells nothing of the rest of the body.
 */
export function readHumanMeasures(
  params: Pick<IAutoMovieHumanInput.IParameters, "body" | "head" | "extremities">,
): Partial<Record<HumanMeasureName, number>> {
  const anatomy: IAutoMovieHumanBodyAnatomy = params.body.anatomy;
  const head: IAutoMovieHumanHeadAnatomy.IInput = params.head ?? {};
  const { hands, arms, feet, legs } = params.extremities ?? {};
  const known: Partial<Record<HumanMeasureName, number>> = {};
  function state(name: HumanMeasureName, ...values: readonly unknown[]): void {
    const measures: readonly number[] = values.filter((value): value is number =>
      typeof value === "number" && Number.isFinite(value) && value > 0);
    if (measures.length > 0)
      known[name] = measures.reduce((sum, value): number => sum + value, 0) / measures.length;
  }
  for (const name of Object.keys(HUMAN_MEASURE_TABLE.female) as HumanMeasureName[])
    if (Object.hasOwn(anatomy, name)) state(name, anatomy[name as keyof IAutoMovieHumanBodyAnatomy]);
  state("headLength", head.length);
  if (head.length !== undefined && head.cephalicIndex !== undefined)
    state("headBreadth", (head.length * head.cephalicIndex) / 100);
  state("headCircumference", head.circumference);
  state("faceWidth", head.faceWidth);
  for (const name of ["handLength", "handBreadth"] as const)
    state(name, hands?.left?.[name], hands?.right?.[name]);
  if (known.handLength === undefined) state("palmLength", hands?.left?.palmLength, hands?.right?.palmLength);
  for (const name of ["footLength", "footBreadth", "ankleHeight"] as const)
    state(name, feet?.left?.[name], feet?.right?.[name]);
  for (const name of ["inseam", "midpatellaHeight"] as const)
    if (known[name] === undefined) state(name, legs?.left?.[name], legs?.right?.[name]);
  for (const name of ["upperArmLength", "forearmLength"] as const)
    if (known[name] === undefined) state(name, arms?.left?.[name], arms?.right?.[name]);
  if (
    known.biacromialBreadth === undefined
    && typeof anatomy.acrossBackShoulderWidth === "number"
    && Number.isFinite(anatomy.acrossBackShoulderWidth)
    && anatomy.acrossBackShoulderWidth > 0
  ) {
    state(
      "biacromialBreadth",
      solveBiacromialFromBackWidth(
        known,
        anatomy.sex ?? "female",
        anatomy.acrossBackShoulderWidth,
        anatomy.cervicaleForward,
      ),
    );
  }
  return known;
}

/**
 * Invert the ISO 8559-1 5.4.3 shoulder-back triangle chord
 * `2 * hypot(biacromial / 2, cervicaleHeight - acromialHeight, shoulderForward - cervicaleForward)`
 * for `biacromialBreadth`, accounting for how `estimateHumanMeasures` shifts unstated
 * landmark heights with `biacromialBreadth`.
 */
function solveBiacromialFromBackWidth(
  known: Readonly<Partial<Record<HumanMeasureName, number>>>,
  sex: AutoMovieHumanSex,
  askedBackWidth: number,
  statedCervicaleForward: number | undefined,
): number {
  const sexIndex: 0 | 1 = sex === "female" ? 0 : 1;
  const cervicaleShare: number = HUMAN_BODY_RELATIONS.cervicaleForward.value[sexIndex];
  const chordAt = (biacromial: number): number => {
    const est: ReturnType<typeof estimateHumanMeasures> =
      estimateHumanMeasures({ ...known, biacromialBreadth: biacromial }, sex);
    const stature: number = est.stature.value;
    const cervicaleForward: number =
      statedCervicaleForward !== undefined && Number.isFinite(statedCervicaleForward)
        ? statedCervicaleForward
        : cervicaleShare * stature;
    const dy: number = est.cervicaleHeight.value - est.acromialHeight.value;
    const dz: number = HUMAN_SHOULDER_DATUM_FORWARD * stature - cervicaleForward;
    return 2 * AutoMovieGeometryMath.hypot(biacromial / 2, AutoMovieGeometryMath.hypot(dy, dz));
  };
  let b0: number = Math.max(1, estimateHumanMeasures(known, sex).biacromialBreadth.value);
  let f0: number = chordAt(b0) - askedBackWidth;
  let b1: number = Math.max(1, b0 - f0);
  for (let round: number = 0; round < 6; ++round) {
    const f1: number = chordAt(b1) - askedBackWidth;
    if (Math.abs(f1) < 1e-6 || Math.abs(f1 - f0) < 1e-12) return b1;
    const next: number = Math.max(1, b1 - (f1 * (b1 - b0)) / (f1 - f0));
    b0 = b1;
    f0 = f1;
    b1 = next;
  }
  return b1;
}
