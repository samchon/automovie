import type { IHumanAngleRange } from "../humanoid-rom/IHumanAngleRange";
import type { IHumanJawRig } from "./IHumanJawRig";

/**
 * Ranges of a jaw's clinical angles, in degrees.
 *
 * The jaw closes no further than rest, where the lips touch and the teeth stand
 * in occlusion: past it the lower crowns and lip would pass through the upper
 * ones. It opens to the maximal opening and turns aside as far as its channels
 * turn it.
 */
export function humanJawConstraint(
  { flexionLimit, channels }: Pick<IHumanJawRig, "flexionLimit" | "channels">,
): Record<"flexion" | "abduction" | "twist", IHumanAngleRange> {
  let abduction: number = 0;
  let twist: number = 0;
  for (const channel of channels) {
    abduction = Math.max(abduction, Math.abs(channel.abduction));
    twist = Math.max(twist, Math.abs(channel.twist));
  }
  return {
    flexion: { min: 0, max: flexionLimit },
    abduction: { min: 0 - abduction, max: abduction },
    twist: { min: 0 - twist, max: twist },
  };
}
