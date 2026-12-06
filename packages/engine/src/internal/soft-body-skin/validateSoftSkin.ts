import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftSkin,
  IAutoMovieSoftTethers,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { validateSoftInteger } from "../soft-body-validation/validateSoftInteger";
import { validateSoftNumeric } from "../soft-body-validation/validateSoftNumeric";
import { SOFT_MAX_PARTICLES } from "../soft-body-limits/SOFT_MAX_PARTICLES";
import { softSkinParticleSurfaced } from "./softSkinParticleSurfaced";

/**
 * Admit a domain's tethers and skin.
 *
 * A tether may not be shorter than its rest distance, or it would pull an
 * unforced rest shape in. Each skinned particle is a lattice particle listed
 * once that no anchor holds, since an anchor overrides its skin. It has one to
 * four weights on distinct bones (Jolt's `cMaxSkinWeights`), each in (0, 1]
 * and summing to 1 within 1e-6, so the blend is a rigid frame's and never
 * scales. Its `maxDistance` is not negative, `Infinity` included. A back stop
 * has a non-negative distance and a positive radius, and needs a lattice
 * triangle around its particle whose three particles are all skinned, since
 * that is where its normal comes from.
 * @param out The collector the domain's validation writes to.
 * @param root The domain's path.
 * @param domain The domain.
 * @param count The lattice's particle count.
 */
export function validateSoftSkin(
  out: IAutoMovieViolationAppendSink,
  root: string,
  domain: IAutoMovieSoftBodyDomain,
  count: number,
): void {
  const tethers: IAutoMovieSoftTethers | null = domain.tethers ?? null;
  if (tethers !== null)
    validateSoftNumeric(
      out,
      `${root}.tethers.stretch`,
      "tether stretch",
      tethers.stretch,
      1,
      false,
      Infinity,
    );
  const skin: IAutoMovieSoftSkin | null = domain.skin ?? null;
  if (skin === null) return;

  // Whether each admitted particle is anchored, skinned and already listed.
  const admitted: number = Math.max(
    0,
    Math.min(count, SOFT_MAX_PARTICLES),
  );
  const anchored: Uint8Array = new Uint8Array(admitted);
  const skinned: Uint8Array = new Uint8Array(admitted);
  const seen: Set<number> = new Set();
  for (const anchor of domain.anchors) anchored[anchor.particle] = 1;
  for (const entry of skin.particles) skinned[entry.particle] = 1;
  skin.particles.forEach(
    (entry: IAutoMovieSoftSkin.IParticle, index: number): void => {
      const path: string = `${root}.skin.particles[${index}]`;
      validateSoftInteger(
        out,
        `${path}.particle`,
        "skinned particle",
        entry.particle,
        0,
        count - 1,
      );
      if (seen.has(entry.particle))
        out.push(
          "type",
          `${path}.particle`,
          `particle ${entry.particle} is already skinned`,
          entry.particle,
        );
      seen.add(entry.particle);
      if (anchored[entry.particle])
        out.push(
          "type",
          `${path}.particle`,
          `particle ${entry.particle} is held by an anchor, which overrides its skin`,
          entry.particle,
        );

      if (entry.weights.length < 1 || entry.weights.length > 4)
        out.push(
          "range",
          `${path}.weights`,
          `a skinned particle needs one to four weights, but has ${entry.weights.length}`,
          entry.weights.length,
        );
      for (const [at, weight] of entry.weights.entries()) {
        validateSoftNumeric(
          out,
          `${path}.weights[${at}].weight`,
          "skin weight",
          weight.weight,
          0,
          true,
          1,
        );
        if (
          entry.weights
            .slice(0, at)
            .some(
              (other: IAutoMovieSoftSkin.IWeight): boolean =>
                other.bone === weight.bone,
            )
        )
          out.push(
            "type",
            `${path}.weights[${at}].bone`,
            `skin bone "${weight.bone}" is weighted twice`,
            weight.bone,
          );
      }
      const sum: number = entry.weights.reduce(
        (total: number, weight: IAutoMovieSoftSkin.IWeight): number =>
          total + weight.weight,
        0,
      );
      if (entry.weights.length !== 0 && Math.abs(sum - 1) > 1e-6)
        out.push(
          "range",
          `${path}.weights`,
          `skin weights must sum to 1, but sum to ${sum}`,
          sum,
          Math.abs(sum - 1),
        );

      validateSoftNumeric(
        out,
        `${path}.maxDistance`,
        "skin max distance",
        entry.maxDistance,
        0,
        false,
        Infinity,
      );
      const backStop: IAutoMovieSoftSkin.IBackStop | null =
        entry.backStop ?? null;
      if (backStop === null) return;
      validateSoftNumeric(
        out,
        `${path}.backStop.distance`,
        "back-stop distance",
        backStop.distance,
        0,
        false,
        Infinity,
      );
      validateSoftNumeric(
        out,
        `${path}.backStop.radius`,
        "back-stop radius",
        backStop.radius,
        0,
        true,
        Infinity,
      );
      if (!softSkinParticleSurfaced(domain, skinned, entry.particle))
        out.push(
          "type",
          `${path}.backStop`,
          `a back stop needs a lattice triangle around particle ${entry.particle} whose three particles are all skinned`,
          entry.particle,
        );
    },
  );
}
