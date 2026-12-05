import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeEquineExpressionCue } from "../../animals/AutoMovieArchetypeEquineExpressionCue";

/**
 * A target's world point at a second.
 * Parameter cue: The facing cue.
 * Returns: The reader of the film second: the world point.
 */
export function prepareTargetEquineExpressionAdmission(
  cue: { readonly target: AutoMovieArchetypeEquineExpressionCue.Target },
): (t: number) => IAutoMovieVector3 {
  const target: AutoMovieArchetypeEquineExpressionCue.Target = cue.target;
  if (target.kind === "point") {
    const point: IAutoMovieVector3 = target.point;
    return (): IAutoMovieVector3 => point;
  }
  return (t: number): IAutoMovieVector3 => target.at(t);
}
