import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/**
 * Whether a skeleton's rest is its own exact reflection across z = 0.
 *
 * Every bone's place must be its counterpart's with z negated, and every turn
 * its counterpart's conjugated by the reflection, in either quaternion sign.
 * An axial bone is its own counterpart.
 */
export function reflectsHumanRest(
  bones: readonly IAutoMovieResolvedBone[],
): boolean {
  const byBone: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = new Map(
    bones.map((bone) => [bone.bone, bone]),
  );
  return bones.every(({ bone, worldPosition: p, worldRotation: q }) => {
    const other: IAutoMovieResolvedBone | undefined = byBone.get(
      bone.replace(/^(left|right)/u, (side) => (side === "left" ? "right" : "left")) as AutoMovieHumanoidBone,
    );
    if (other === undefined) return false;
    const { worldPosition: o, worldRotation: r } = other;
    return o.x === p.x && o.y === p.y && o.z === -p.z &&
      [1, -1].some((sign) => r.x === -sign * q.x && r.y === -sign * q.y && r.z === sign * q.z && r.w === sign * q.w);
  });
}
