import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanHeadAnatomy,
  IAutoMovieHumanInput,
} from "@automovie/interface";

import { HUMAN_MEASURE_TABLE } from "./HUMAN_MEASURE_TABLE";
import type { HumanMeasureName } from "./HumanMeasureName";

/**
 * The biacromial breadth as a share of the tape from shoulder point to shoulder point over
 * the back neck point. ESTIMATE: read on the drawn skin of one woman, 327.5 mm on 344.83 mm.
 */
const BIACROMIAL_ON_BACK: number = 327.5 / 344.83;

/**
 * The known measures of a person under the names of the joint distribution. A value that
 * can be no measure tells nothing.
 *
 * The distribution knows one side, so a hand or a foot enters as the mean of the two, or
 * as the one that was measured. An arm or a leg enters so where the body
 * states no such measure. Each side keeps its own measures where a body is built.
 *
 * The width over the shoulders was surveyed with no other measure of them. It enters as the
 * breadth of the bones that hold the shoulder points, where that was not taken.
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
  if (known.biacromialBreadth === undefined && anatomy.acrossBackShoulderWidth !== undefined)
    state("biacromialBreadth", BIACROMIAL_ON_BACK * anatomy.acrossBackShoulderWidth);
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
  return known;
}
