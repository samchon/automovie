import type { IAutoMovieHumanInput } from "@automovie/interface";

/** A stated side takes precedence over the survey's shared prediction. */
export function humanMeasuredLimbs(
  extremities: IAutoMovieHumanInput.IParameters["extremities"],
): Readonly<Record<"upperArmLength" | "forearmLength" | "inseam" | "midpatellaHeight", number | undefined>> {
  const { arms, legs } = extremities ?? {};
  return {
    upperArmLength: arms?.left?.upperArmLength ?? arms?.right?.upperArmLength,
    forearmLength: arms?.left?.forearmLength ?? arms?.right?.forearmLength,
    inseam: legs?.left?.inseam ?? legs?.right?.inseam,
    midpatellaHeight: legs?.left?.midpatellaHeight ?? legs?.right?.midpatellaHeight,
  };
}
