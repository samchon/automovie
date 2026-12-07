import type { IEquineSwimStrokeJoint } from "./IEquineSwimStrokeJoint";
import { wrapEquineSwimStroke } from "./wrapEquineSwimStroke";

/**
 * One joint's angle on its two minimum-jerk segments between its extremes.
 */
export function prepareCycleEquineSwimStroke(
  joint: IEquineSwimStrokeJoint,
  share: (u: number) => number,
): (phase: number) => number {
  const { flexion, extension, flexed, extended } = joint;
  const toFlexion: number = wrapEquineSwimStroke(flexed - extended);
  return (phase: number): number => {
    const since: number = wrapEquineSwimStroke(phase - extended);
    if (since <= toFlexion)
      return extension + (flexion - extension) * share(since / toFlexion);
    return (
      flexion +
      (extension - flexion) * share((since - toFlexion) / (1 - toFlexion))
    );
  };
}
