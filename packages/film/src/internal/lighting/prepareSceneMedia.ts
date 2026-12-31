import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMedium,
  IAutoMovieRigidTransform,
  IAutoMovieSceneMedium,
} from "@automovie/interface";

// Koschmieder meteorological visibility contrast threshold (2% transmittance -> -ln(0.02) = 3.912023...).
const VISIBILITY_CONTRAST_LOG: number = -AutoMovieGeometryMath.log(0.02);

/**
 * Evaluate authored scene media (`IAutoMovieSceneMedium`) at one scene second
 * into world-space `IAutoMovieMedium` records for the film view and renderer
 * (#8789 D3).
 *
 * - Converts `visibility` metres to extinction `-ln(0.02) / meters` (2%
 *   transmittance at the stated visibility distance).
 * - Samples constant or piecewise-linear `amount` over time, omitting zero-density
 *   media so clear air starts no medium pass.
 * - Composes ellipsoid or layer frames with an optional moving `carrier` body.
 * - Reports invalid optics, shapes or missing carriers in `findings` while
 *   preserving every valid medium.
 */
export function prepareSceneMedia(props: {
  readonly media: readonly IAutoMovieSceneMedium[];
  readonly seconds: number;
  readonly readCarrier?: (
    bodyId: string,
    seconds: number,
  ) => IAutoMovieRigidTransform | null;
}): {
  readonly media: readonly IAutoMovieMedium[];
  readonly findings: readonly { readonly path: string; readonly reason: string }[];
} {
  const resolved: IAutoMovieMedium[] = [];
  const findings: { readonly path: string; readonly reason: string }[] = [];

  for (let i: number = 0; i < props.media.length; ++i) {
    const entry: IAutoMovieSceneMedium = props.media[i]!;
    const path: string = `media[${i}]`;

    if (entry.anisotropy <= -1 || entry.anisotropy >= 1) {
      findings.push({
        path: `${path}.anisotropy`,
        reason: `Medium "${entry.id}" anisotropy must lie strictly within (-1, 1).`,
      });
      continue;
    }

    let baseScattering: number;
    let baseAbsorption: number;
    if (entry.optics.type === "coefficients") {
      if (
        entry.optics.scattering < 0 ||
        entry.optics.absorption < 0 ||
        entry.optics.scattering === Infinity ||
        entry.optics.absorption === Infinity
      ) {
        findings.push({
          path: `${path}.optics`,
          reason: `Medium "${entry.id}" scattering and absorption must be non-negative finite numbers.`,
        });
        continue;
      }
      baseScattering = entry.optics.scattering;
      baseAbsorption = entry.optics.absorption;
    } else {
      const meters: number = entry.optics.meters;
      const albedo: number = entry.optics.albedo ?? 1;
      if (meters <= 0 || meters === Infinity) {
        findings.push({
          path: `${path}.optics.meters`,
          reason: `Medium "${entry.id}" visibility distance must be positive.`,
        });
        continue;
      }
      if (albedo < 0 || albedo > 1) {
        findings.push({
          path: `${path}.optics.albedo`,
          reason: `Medium "${entry.id}" single-scattering albedo must lie in [0, 1].`,
        });
        continue;
      }
      const extinction: number = VISIBILITY_CONTRAST_LOG / meters;
      baseScattering = extinction * albedo;
      baseAbsorption = extinction * (1 - albedo);
    }

    const amount: number = sampleAmount(entry.amount, props.seconds);
    if (amount < 0 || amount === Infinity) {
      findings.push({
        path: `${path}.amount`,
        reason: `Medium "${entry.id}" amount must be non-negative.`,
      });
      continue;
    }
    const scattering: number = baseScattering * amount;
    const absorption: number = baseAbsorption * amount;
    if (scattering + absorption === 0) continue;

    let carrierFrame: IAutoMovieRigidTransform | null = null;
    if (entry.carrier !== undefined) {
      carrierFrame = props.readCarrier?.(entry.carrier, props.seconds) ?? null;
      if (carrierFrame === null) {
        findings.push({
          path: `${path}.carrier`,
          reason: `Medium "${entry.id}" carrier body "${entry.carrier}" has no pose at ${props.seconds} s.`,
        });
        continue;
      }
    }

    if (entry.shape === undefined) {
      resolved.push({
        scattering,
        absorption,
        anisotropy: entry.anisotropy,
      });
      continue;
    }

    if (entry.shape.type === "ellipsoid") {
      const { center, rotation, radii } = entry.shape;
      if (radii.x <= 0 || radii.y <= 0 || radii.z <= 0) {
        findings.push({
          path: `${path}.shape.radii`,
          reason: `Medium "${entry.id}" ellipsoid radii must be positive.`,
        });
        continue;
      }
      const worldCenter =
        carrierFrame === null
          ? { x: center.x, y: center.y, z: center.z }
          : AutoMovieGeometryVector3.add(
              carrierFrame.position,
              AutoMovieGeometryQuaternion.rotateVector(
                carrierFrame.rotation,
                center,
              ),
            );
      const worldRotation =
        carrierFrame === null
          ? { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w }
          : AutoMovieGeometryQuaternion.normalize(
              AutoMovieGeometryQuaternion.multiply(
                carrierFrame.rotation,
                rotation,
              ),
            );
      resolved.push({
        scattering,
        absorption,
        anisotropy: entry.anisotropy,
        within: {
          center: worldCenter,
          rotation: worldRotation,
          radii: { x: radii.x, y: radii.y, z: radii.z },
        },
      });
      continue;
    }

    // shape.type === "layer"
    if (
      entry.shape.scaleHeight <= 0 ||
      entry.shape.scaleHeight === Infinity
    ) {
      findings.push({
        path: `${path}.shape.scaleHeight`,
        reason: `Medium "${entry.id}" layer scaleHeight must be positive.`,
      });
      continue;
    }
    const baseHeight: number =
      entry.shape.baseHeight +
      (carrierFrame === null ? 0 : carrierFrame.position.y);
    resolved.push({
      scattering,
      absorption,
      anisotropy: entry.anisotropy,
      layer: {
        baseHeight,
        scaleHeight: entry.shape.scaleHeight,
      },
    });
  }

  return { media: resolved, findings };
}

function sampleAmount(
  amount: IAutoMovieSceneMedium["amount"],
  seconds: number,
): number {
  if (amount === undefined) return 1;
  if (typeof amount === "number") return amount;
  if (amount.length === 0) return 1;
  if (amount.length === 1 || seconds <= amount[0]!.at) return amount[0]!.value;
  const last = amount[amount.length - 1]!;
  if (seconds >= last.at) return last.value;
  for (let i: number = 0; i < amount.length - 1; ++i) {
    const a = amount[i]!;
    const b = amount[i + 1]!;
    if (seconds >= a.at && seconds <= b.at) {
      const dt: number = b.at - a.at;
      if (dt <= 0) return b.value;
      const u: number = (seconds - a.at) / dt;
      return a.value + (b.value - a.value) * u;
    }
  }
  return last.value;
}
