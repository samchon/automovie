import {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftSkin,
  IAutoMovieSoftTethers,
  type IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { AutoMovieEngineSoftBody } from "../../soft/AutoMovieEngineSoftBody";
import { AutoMovieEngineSoftMaxParticles } from "../../soft/AutoMovieEngineSoftMaxParticles";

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
 * Parameter out: The collector the domain's validation writes to.
 * Parameter root: The domain's path.
 * Parameter domain: The domain.
 * Parameter count: The lattice's particle count.
 */
export function validateSoftSkin(
  out: IAutoMovieViolationAppendSink,
  root: string,
  domain: IAutoMovieSoftBodyDomain,
  count: number,
): void {
  const tethers: IAutoMovieSoftTethers | null = domain.tethers ?? null;
  if (tethers !== null)
    AutoMovieEngineSoftBody.validateSoftNumeric(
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
    Math.min(count, AutoMovieEngineSoftMaxParticles),
  );
  const anchored: Uint8Array = new Uint8Array(admitted);
  const skinned: Uint8Array = new Uint8Array(admitted);
  const seen: Set<number> = new Set();
  for (const anchor of domain.anchors) anchored[anchor.particle] = 1;
  for (const entry of skin.particles) skinned[entry.particle] = 1;
  skin.particles.forEach(
    (entry: IAutoMovieSoftSkin.IParticle, index: number): void => {
      const path: string = `${root}.skin.particles[${index}]`;
      AutoMovieEngineSoftBody.validateSoftInteger(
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
        AutoMovieEngineSoftBody.validateSoftNumeric(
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

      AutoMovieEngineSoftBody.validateSoftNumeric(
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
      AutoMovieEngineSoftBody.validateSoftNumeric(
        out,
        `${path}.backStop.distance`,
        "back-stop distance",
        backStop.distance,
        0,
        false,
        Infinity,
      );
      AutoMovieEngineSoftBody.validateSoftNumeric(
        out,
        `${path}.backStop.radius`,
        "back-stop radius",
        backStop.radius,
        0,
        true,
        Infinity,
      );
      if (!surfaced(domain, skinned, entry.particle))
        out.push(
          "type",
          `${path}.backStop`,
          `a back stop needs a lattice triangle around particle ${entry.particle} whose three particles are all skinned`,
          entry.particle,
        );
    },
  );
}

/**
 * Whether some lattice triangle around a particle has all three of its
 * particles skinned, in the triangulation `softBodySkinTargets` reads.
 */
function surfaced(
  domain: IAutoMovieSoftBodyDomain,
  skinned: Uint8Array,
  particle: number,
): boolean {
  if (skinned[particle] !== 1) return false;
  const columns: number = domain.lattice.columns;
  const rows: number = domain.lattice.rows;
  if (
    !Number.isInteger(columns) ||
    columns < 1 ||
    !Number.isInteger(rows) ||
    rows < 1
  )
    return false;
  const column: number = particle % columns;
  const row: number = (particle - column) / columns;
  for (let r: number = row - 1; r <= row; ++r)
    for (let c: number = column - 1; c <= column; ++c) {
      if (r < 0 || c < 0 || r + 1 >= rows || c + 1 >= columns) continue;
      const p: number = r * columns + c;
      for (const [a, b, d] of [
        [p, p + 1, p + columns + 1],
        [p, p + columns + 1, p + columns],
      ] as const)
        if (
          (a === particle || b === particle || d === particle) &&
          skinned[a] === 1 &&
          skinned[b] === 1 &&
          skinned[d] === 1
        )
          return true;
    }
  return false;
}
