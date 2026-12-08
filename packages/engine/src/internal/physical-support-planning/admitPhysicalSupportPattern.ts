import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
} from "@automovie/interface";

export function admitPhysicalSupportPattern(
  profile: IAutoMoviePhysicalProfile,
  pattern: IAutoMovieFootfallPattern,
  stepping: boolean,
): void {
  /*
   * Admit shared support geometry before tracking or recovery can dereference a
   * carrier.
   */
  const known: string[] = profile.segments.map(
    (segment: IAutoMoviePhysicalSegment): string => segment.bone,
  );
  function names(values: string[]): boolean {
    return (
      values.every(
        (bone: string, index: number): boolean =>
          values.indexOf(bone) === index && known.includes(bone),
      )
    );
  }
  if (
    !pattern.id.trim() ||
    !pattern.limbs.length ||
    pattern.minimumSupports < 0 ||
    pattern.minimumSupports > pattern.limbs.length - (stepping ? 1 : 0)
  )
    throw new Error("Invalid physical support pattern");
  for (const [index, limb] of pattern.limbs.entries()) {
    if (
      !known.includes(limb.bone) ||
      pattern.limbs
        .slice(0, index)
        .some((earlier): boolean => earlier.bone === limb.bone) ||
      !names(limb.chain) ||
      !limb.chain.length ||
      limb.chain.at(-1) !== limb.bone ||
      limb.chain.some(
        (bone: string, index: number): boolean =>
          index > 0 &&
          !profile.joints.some(
            (joint: IAutoMoviePhysicalJoint): boolean =>
              joint.parent === limb.chain[index - 1] && joint.child === bone,
          ),
      ) ||
      (limb.contacts !== undefined && !names(limb.contacts))
    )
      throw new Error("Invalid physical support carrier or chain");

    if (limb.reach) {
      const root: number = limb.chain.indexOf(limb.reach.root);
      if (
        root < 0 ||
        limb.chain.indexOf(limb.reach.middle) !== root + 1 ||
        limb.chain.indexOf(limb.reach.tip) !== root + 2
      )
        throw new Error("Invalid physical two-link support reach");
    }
    if (limb.floorPoints !== undefined) {
      if (limb.floorPoints.length > 64)
        throw new Error("Invalid physical support-plane witnesses");
      for (const point of limb.floorPoints)
        if (
          !known.includes(point.bone) ||
          !(limb.contacts ?? [limb.bone]).includes(point.bone)
        )
          throw new Error("Invalid physical support-plane witness carrier");
    }
    if (
      limb.phase < 0 ||
      limb.phase >= 1 ||
      limb.duty < 0 ||
      limb.duty > 1 ||
      !limb.stride.length
    )
      throw new Error("Invalid physical support timing or stride");
    for (const [index, sample] of limb.stride.entries())
      if (
        sample.speed < 0 ||
        sample.length <= 0 ||
        (index > 0 && sample.speed <= limb.stride[index - 1]!.speed)
      )
        throw new Error("Invalid physical support stride samples");
  }
}
