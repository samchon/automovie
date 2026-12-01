import { IAutoMovieSoftSkin } from "@automovie/interface";

/*
 * Prepare one free skinned particle's projection against its skin, in place: within
 * `maxDistance` of its skinned position, then out of its back-stop sphere, or
 * onto the skinned position when `maxDistance` is zero. `index` is the
 * particle's place in the skin, which indexes `target` and `normal`.
 *
 * Ported from Jolt Physics (MIT), `SoftBodyMotionProperties.cpp`,
 * `ApplySkinConstraints`; `prepareProjectSoftBodySkin` gives the departures. The
 * back stop runs last, so the particle always leaves outside its sphere.
 */
export function prepareProjectSoftBodySkinParticle(
  entry: IAutoMovieSoftSkin.IParticle,
  index: number,
): (
  predicted: Float64Array<ArrayBufferLike>,
  target: Float64Array<ArrayBufferLike>,
  normal: Float64Array<ArrayBufferLike>,
) => void {
  const x: number = entry.particle * 3;
  const y: number = x + 1;
  const z: number = x + 2;
  if (entry.maxDistance === 0)
    return (
      predicted: Float64Array<ArrayBufferLike>,
      target: Float64Array<ArrayBufferLike>,
    ): void => {
      predicted[x] = target[index * 3];
      predicted[y] = target[index * 3 + 1];
      predicted[z] = target[index * 3 + 2];
    };
  // An unbounded `maxDistance` squares to infinity, which no offset exceeds,
  // so only the back stop acts.
  const limit: number = entry.maxDistance * entry.maxDistance;
  const declared: IAutoMovieSoftSkin.IBackStop | null = entry.backStop ?? null;
  const backStop: IAutoMovieSoftSkin.IBackStop | null =
    declared === null || declared.distance >= entry.maxDistance
      ? null
      : declared;
  return (
    predicted: Float64Array<ArrayBufferLike>,
    target: Float64Array<ArrayBufferLike>,
    normal: Float64Array<ArrayBufferLike>,
  ): void => {
    const sx: number = target[index * 3];
    const sy: number = target[index * 3 + 1];
    const sz: number = target[index * 3 + 2];
    const ox: number = predicted[x] - sx;
    const oy: number = predicted[y] - sy;
    const oz: number = predicted[z] - sz;
    const offset: number = ox * ox + oy * oy + oz * oz;
    if (offset > limit) {
      const scale: number = Math.sqrt(limit / offset);
      predicted[x] = sx + ox * scale;
      predicted[y] = sy + oy * scale;
      predicted[z] = sz + oz * scale;
    }

    const nx: number = normal[index * 3];
    const ny: number = normal[index * 3 + 1];
    const nz: number = normal[index * 3 + 2];
    if (backStop === null || (nx === 0 && ny === 0 && nz === 0)) return;
    const { distance, radius } = backStop;
    const reach: number = distance + radius;
    const cx: number = sx - nx * reach;
    const cy: number = sy - ny * reach;
    const cz: number = sz - nz * reach;
    const dx: number = predicted[x] - cx;
    const dy: number = predicted[y] - cy;
    const dz: number = predicted[z] - cz;
    const squared: number = dx * dx + dy * dy + dz * dz;
    if (squared >= radius * radius) return;
    const length: number = Math.sqrt(squared);
    const scale: number = length > 0 ? radius / length : 0;
    predicted[x] = cx + (length > 0 ? dx * scale : nx * radius);
    predicted[y] = cy + (length > 0 ? dy * scale : ny * radius);
    predicted[z] = cz + (length > 0 ? dz * scale : nz * radius);
  };
}
