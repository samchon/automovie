import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel as AutoMovieMotionHumanChannelContract,
} from "@automovie/interface";

/*
 * The channel that owns a bone's joint.
 * Parameter bone: The bone.
 * Returns: Its channel.
 */
export function motionHumanChannel(
  bone: AutoMovieHumanoidBone,
): AutoMovieMotionHumanChannelContract {
  const side: AutoMovieHumanSide | undefined = bone.startsWith("left")
    ? "left"
    : bone.startsWith("right")
      ? "right"
      : undefined;
  if (side === undefined)
    return bone === "neck" || bone === "head" || bone === "jaw"
      ? "head"
      : "trunk";
  const part: string = bone.slice(side.length);
  if (part === "Eye") return "head";
  if (part === "Shoulder") return "trunk";
  if (/^(Thumb|Index|Middle|Ring|Little)/.test(part)) return `${side}Hand`;
  if (part === "UpperArm" || part === "LowerArm" || part === "Hand")
    return `${side}Arm`;
  return `${side}Leg`;
}
