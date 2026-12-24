import type {
  AutoMovieMorphTargetDriverFactor,
  IAutoMovieDrivenCurve,
} from "@automovie/interface";

/** The factor of a target's driver that is the weight written on an expression. */
export function weighHumanExpression(
  target: string,
): AutoMovieMorphTargetDriverFactor {
  const curve: IAutoMovieDrivenCurve = {
    points: [
      { source: 0, output: 0 },
      { source: 1, output: 1 },
    ],
  };
  return { type: "expression", target, curve };
}
