import type {
  AutoMovieHumanDigit,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

/**
 * The digit that owns a bone's joint, for a finger or thumb bone.
 * Parameter bone: The bone.
 * Returns: Its digit; none for a bone of no digit.
 */
export function humanChannelDigit(
  bone: AutoMovieHumanoidBone,
): AutoMovieHumanDigit | undefined {
  const found: RegExpMatchArray | null = bone.match(
    /^(left|right)(Thumb|Index|Middle|Ring|Little)/,
  );
  return found === null
    ? undefined
    : (`${found[1]}${found[2]}` as AutoMovieHumanDigit);
}
