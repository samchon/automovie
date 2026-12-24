import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanHeadAnatomy,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { HUMAN_MEASURE_TABLE } from "./HUMAN_MEASURE_TABLE";
import type { HumanMeasureName } from "./HumanMeasureName";

/**
 * The known measures of a person under the names of the joint distribution.
 *
 * The distribution knows one side, so a hand or a foot enters as the mean of the two.
 * Each side keeps its own measures where a body is built.
 */
export function readHumanMeasures(
  params: Pick<IAutoMovieHumanParameters, "body"> & Partial<IAutoMovieHumanParameters>,
): Partial<Record<HumanMeasureName, number>> {
  const anatomy: IAutoMovieHumanBodyAnatomy = params.body.anatomy;
  const head: IAutoMovieHumanHeadAnatomy.IInput = params.head ?? {};
  const { hands, feet } = params.extremities ?? {};
  const known: Partial<Record<HumanMeasureName, number>> = {};
  function state(name: HumanMeasureName, value: number | undefined): void {
    if (value !== undefined) known[name] = value;
  }
  for (const name of Object.keys(HUMAN_MEASURE_TABLE.female) as HumanMeasureName[])
    if (Object.hasOwn(anatomy, name))
      state(name, anatomy[name as keyof IAutoMovieHumanBodyAnatomy] as number | undefined);
  state("headLength", head.length);
  if (head.length !== undefined && head.cephalicIndex !== undefined)
    state("headBreadth", (head.length * head.cephalicIndex) / 100);
  state("headCircumference", head.circumference);
  state("faceWidth", head.faceWidth);
  for (const [name, pair] of [
    ["handLength", hands && [hands.left.handLength, hands.right.handLength]],
    ["palmLength", hands && [hands.left.palmLength, hands.right.palmLength]],
    ["handBreadth", hands && [hands.left.handBreadth, hands.right.handBreadth]],
    ["footLength", feet && [feet.left.footLength, feet.right.footLength]],
    ["footBreadth", feet && [feet.left.footBreadth, feet.right.footBreadth]],
    ["ankleHeight", feet && [feet.left.ankleHeight, feet.right.ankleHeight]],
  ] as const)
    state(name, pair && (pair[0]! + pair[1]!) / 2);
  return known;
}
