/**
 * Prepare a tether set's projection, which moves every free particle that lies
 * beyond its tether onto the tether's sphere about its root, in place, and adds
 * the projection's multiplier to `lambda`; the root does not move.
 *
 * Ported from Jolt Physics (MIT), `SoftBodyMotionProperties.cpp`,
 * `ApplyLRAConstraints`. A tether is an inequality with no compliance: it
 * projects only a particle farther than its length, so the cloth within it
 * moves under its own constraints. Particles are visited in index order; each
 * projection reads only its root, which no tether moves, so the order cannot
 * change the result.
 *
 * Jolt keeps no multiplier, but the held loads read one. The projection is
 * the XPBD step of C = |x - root| - length at zero compliance with the root
 * held (Macklin, Müller and Chentanez 2016): grad C is the unit direction n
 * from the root, so dlambda = -C / w and the particle moves by w dlambda n =
 * -C n, exactly onto the sphere. Each particle's multiplier sits at its own
 * index, kilogram metres, and is negative for a tether that pulled.
 */
export function prepareProjectSoftBodyTethers(
  root: Int32Array<ArrayBufferLike>,
  length: Float64Array<ArrayBufferLike>,
): (
  predicted: Float64Array<ArrayBufferLike>,
  inverseMass: Float64Array<ArrayBufferLike>,
  lambda: Float64Array<ArrayBufferLike>,
) => void {
  const tethered: {
    particle: number;
    start: number;
    anchor: number;
    limit: number;
    limitSquared: number;
  }[] = [];
  for (let particle: number = 0; particle < root.length; ++particle)
    if (root[particle] >= 0) {
      const limit: number = length[particle];
      tethered.push({
        particle,
        start: particle * 3,
        anchor: root[particle] * 3,
        limit,
        limitSquared: limit * limit,
      });
    }
  return (
    predicted: Float64Array<ArrayBufferLike>,
    inverseMass: Float64Array<ArrayBufferLike>,
    lambda: Float64Array<ArrayBufferLike>,
  ): void => {
    for (const { particle, start, anchor, limit, limitSquared } of tethered) {
      if (inverseMass[particle] === 0) continue;
      const dx: number = predicted[start] - predicted[anchor];
      const dy: number = predicted[start + 1] - predicted[anchor + 1];
      const dz: number = predicted[start + 2] - predicted[anchor + 2];
      const squared: number = dx * dx + dy * dy + dz * dz;
      if (squared <= limitSquared) continue;
      const distance: number = Math.sqrt(squared);
      const scale: number = limit / distance;
      lambda[particle] -= (distance - limit) / inverseMass[particle];
      predicted[start] = predicted[anchor] + dx * scale;
      predicted[start + 1] = predicted[anchor + 1] + dy * scale;
      predicted[start + 2] = predicted[anchor + 2] + dz * scale;
    }
  };
}
