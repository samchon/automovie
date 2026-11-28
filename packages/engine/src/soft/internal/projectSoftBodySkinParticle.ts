import { IAutoMovieSoftSkin } from "@automovie/interface";

/*
 * Project one free skinned particle against its skin, in place: within
 * `maxDistance` of its skinned position, then out of its back-stop sphere, or
 * onto the skinned position when `maxDistance` is zero. `index` is the
 * particle's place in the skin, which indexes `target` and `normal`.
 *
 * Ported from Jolt Physics (MIT), `SoftBodyMotionProperties.cpp`,
 * `ApplySkinConstraints`; `projectSoftBodySkin` gives the departures. The back
 * stop runs last, so the particle always leaves outside its sphere.
 */
export function projectSoftBodySkinParticle(
  predicted: Float64Array<ArrayBufferLike>,
  entry: IAutoMovieSoftSkin.IParticle,
  index: number,
  target: Float64Array<ArrayBufferLike>,
  normal: Float64Array<ArrayBufferLike>,
): void {
  const particle: number = entry.particle;
  const sx: number = target[index * 3];
  const sy: number = target[index * 3 + 1];
  const sz: number = target[index * 3 + 2];
  if (entry.maxDistance === 0) {
    predicted[particle * 3] = sx;
    predicted[particle * 3 + 1] = sy;
    predicted[particle * 3 + 2] = sz;
    return;
  }
  // An unbounded `maxDistance` squares to infinity, which no offset exceeds,
  // so only the back stop acts.
  const ox: number = predicted[particle * 3] - sx;
  const oy: number = predicted[particle * 3 + 1] - sy;
  const oz: number = predicted[particle * 3 + 2] - sz;
  const offset: number = ox * ox + oy * oy + oz * oz;
  const limit: number = entry.maxDistance * entry.maxDistance;
  if (offset > limit) {
    const scale: number = Math.sqrt(limit / offset);
    predicted[particle * 3] = sx + ox * scale;
    predicted[particle * 3 + 1] = sy + oy * scale;
    predicted[particle * 3 + 2] = sz + oz * scale;
  }

  const nx: number = normal[index * 3];
  const ny: number = normal[index * 3 + 1];
  const nz: number = normal[index * 3 + 2];
  const backStop: IAutoMovieSoftSkin.IBackStop | null = entry.backStop ?? null;
  if (
    backStop === null ||
    backStop.distance >= entry.maxDistance ||
    (nx === 0 && ny === 0 && nz === 0)
  )
    return;
  const reach: number = backStop.distance + backStop.radius;
  const cx: number = sx - nx * reach;
  const cy: number = sy - ny * reach;
  const cz: number = sz - nz * reach;
  const dx: number = predicted[particle * 3] - cx;
  const dy: number = predicted[particle * 3 + 1] - cy;
  const dz: number = predicted[particle * 3 + 2] - cz;
  const squared: number = dx * dx + dy * dy + dz * dz;
  if (squared >= backStop.radius * backStop.radius) return;
  const length: number = Math.sqrt(squared);
  const scale: number = length > 0 ? backStop.radius / length : 0;
  predicted[particle * 3] =
    cx + (length > 0 ? dx * scale : nx * backStop.radius);
  predicted[particle * 3 + 1] =
    cy + (length > 0 ? dy * scale : ny * backStop.radius);
  predicted[particle * 3 + 2] =
    cz + (length > 0 ? dz * scale : nz * backStop.radius);
}
