import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieEffectParticle,
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare the share of light that passes an effect's particles on the way from
 * a point to the camera, from zero through one.
 *
 * Each particle is a flat disc of its own size and opacity, turned to the
 * camera, or lying on the surface it settled on. Drawn one over the other, the
 * discs a sight line crosses let through the product of `1 - opacity`. The
 * order does not matter, and particles behind the point or the camera take
 * nothing.
 *
 * @returns A reader of world points in metres.
 */
export function prepareParticleTransmittance(
  camera: IAutoMovieResolvedCamera,
  particles: readonly IAutoMovieEffectParticle[],
): (point: IAutoMovieVector3) => number {
  const forward: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    camera.rotation,
    { x: 0, y: 0, z: -1 },
  );
  const discs = particles.map((particle) => {
    const normal: IAutoMovieVector3 = particle.normal ?? forward;
    const center: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      particle.position,
      camera.position,
    );
    return {
      normal,
      center,
      size: particle.size,
      opacity: particle.opacity,
      height: AutoMovieGeometryVector3.dot(normal, center),
    };
  });
  return (point) => {
    const sight: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      point,
      camera.position,
    );
    let passed: number = 1;
    for (const { normal, center, size, opacity, height } of discs) {
      const slope: number = AutoMovieGeometryVector3.dot(normal, sight);
      if (slope === 0) continue;
      const share: number = height / slope;
      if (share <= 0 || share >= 1) continue;
      const x: number = sight.x * share - center.x;
      const y: number = sight.y * share - center.y;
      const z: number = sight.z * share - center.z;
      passed *= 1 - opacity * discCover(Math.sqrt(x * x + y * y + z * z) / size);
    }
    return passed;
  };
}

/**
 * Cover of a drawn particle at a distance from its centre, in parts of its
 * size: full inside, fading smoothly to nothing at its rim.
 */
function discCover(radius: number): number {
  // @todo The renderer writes the same two radii into its particle shader. Once
  // `IAutoMovieEffectRecipe` declares the profile of a particle, read it here
  // and there.
  const fade: number = Math.min(1, Math.max(0, (radius - 0.28) / (0.5 - 0.28)));
  return 1 - fade * fade * (3 - 2 * fade);
}
