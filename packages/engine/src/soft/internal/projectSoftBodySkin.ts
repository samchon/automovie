import { IAutoMovieSoftSkin } from "@automovie/interface";

import { projectSoftBodySkinParticle } from "./projectSoftBodySkinParticle";

/*
 * Project every skinned particle against its skin, in place, in skin order:
 * within `maxDistance` of its skinned position, then out of its back-stop
 * sphere, or onto the skinned position when `maxDistance` is zero
 * (`projectSoftBodySkinParticle`).
 *
 * Ported from Jolt Physics (MIT), `SoftBodyMotionProperties.cpp`,
 * `ApplySkinConstraints`. The back stop's centre is the skinned position moved
 * `distance + radius` against the normal; a particle inside the sphere is moved
 * radially onto it, or along the normal when it sits at the centre. A back stop
 * not nearer than `maxDistance` is disabled, as in Jolt, since the distance
 * limit already keeps the particle in front of it. Three deliberate
 * departures. Jolt pushes out of the back stop before it clamps the distance,
 * and the clamp's chord toward the skinned position, which lies on the
 * sphere's surface when `distance` is zero, re-enters the sphere by up to its
 * sagitta; clamping first leaves no penetration. Jolt interpolates the
 * skinned position from the previous to the current pose across its
 * iterations because each of them is a substep, while every sweep here solves
 * the same step's end, so each uses that step's skinned position. A zero
 * normal (no skinned triangle, or one that collapsed) leaves the back stop
 * out, where Jolt would centre the sphere on the skinned position itself. A
 * held particle keeps its anchor's target.
 */
export function projectSoftBodySkin(
  predicted: Float64Array<ArrayBufferLike>,
  inverseMass: Float64Array<ArrayBufferLike>,
  skin: IAutoMovieSoftSkin,
  target: Float64Array<ArrayBufferLike>,
  normal: Float64Array<ArrayBufferLike>,
): void {
  skin.particles.forEach(
    (entry: IAutoMovieSoftSkin.IParticle, index: number): void => {
      if (inverseMass[entry.particle] !== 0)
        projectSoftBodySkinParticle(predicted, entry, index, target, normal);
    },
  );
}
