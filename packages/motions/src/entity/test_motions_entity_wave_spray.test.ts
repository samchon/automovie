import { AutoMovieEngineFluid } from "@automovie/engine";
import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidSpray,
  IAutoMovieFluidSprayParticle,
  IAutoMovieFluidSpraySample,
  IAutoMovieFluidState,
} from "@automovie/interface";
import { AutoMovieMotionWave } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { fluidDomain } from "../../../../test/src/support/motions/fluidDomain";
import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * A decorative spray follows the authored film cue and solved water heights.
 *
 * Scenarios:
 * 1. At the cue a particle starts at the cell centre and free surface. The
 *    last state owns the last film step, and both outside reads are inactive.
 * 2. At step five near and far cameras keep distinct live particles. Their
 *    displayed positions follow the independently calculated ballistic heights.
 * 3. Seek backwards and then revisit seeded spray. An alternate seed changes
 *    its world position, while the original result repeats in a fresh list.
 * 4. An invalid emitter cell, mismatched snapshots, incomplete clock and a
 *    film origin that merges adjacent ticks are refused before playback.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the distinct cue, fixed-step, particle and admission witnesses.
 * @evidence contracts/development/testing.md#behavioral-verification Solves a one-cell pool through the public Engine and reads world particles through the public Motions entry.
 * @evidence contracts/development/testing.md#independent-expectations Cell area, inflow, emitter rate and gravity determine literal hand calculations for particle position, LOD and expiry.
 */
export function test_motions_entity_wave_spray(): void {
  const jet: IAutoMovieFluidSpray = {
    id: "jet",
    column: 0,
    row: 0,
    rate: 8,
    lifetime: 0.5,
    speed: 3,
    direction: { x: 0, y: 1, z: 0 },
    spread: 0,
    size: 0.02,
    seed: 11,
    maxParticles: 2,
    lodDistance: 10,
  };
  const mist: IAutoMovieFluidSpray = {
    ...jet,
    id: "mist",
    rate: 4,
    spread: 0.25,
    seed: 42,
    maxParticles: 1,
  };
  const domain: IAutoMovieFluidDomain = fluidDomain({
    grid: {
      columns: 1,
      rows: 1,
      cellX: 2,
      cellZ: 4,
      origin: { x: 3, y: 5, z: -4 },
    },
    bed: [0.5],
    depth: [0.25],
    solid: [false],
    sources: [
      { id: "inflow", column: 0, row: 0, flowRate: 2, start: 0, end: null },
    ],
    sprays: [jet, mist],
  });
  const states: IAutoMovieFluidState[] = Array.from(
    { length: 8 },
    (_, step): IAutoMovieFluidState =>
      AutoMovieEngineFluid.simulateFluidDomain(domain, step),
  );
  const prepared: AutoMovieMotionWave.IPreparedSpray = prepare({
    domain,
    states,
    start: 4,
  });
  const middle: IAutoMovieFluidSpraySample = at(prepared, 4.625);
  const away: IAutoMovieFluidSpraySample = at(prepared, 4.625, 10);
  const first: IAutoMovieFluidSpraySample = at(prepared, 4);
  const replay: IAutoMovieFluidSpraySample = at(prepared, 4.625);
  const other: IAutoMovieFluidSpraySample = at(
    prepare({
      domain: { ...domain, sprays: [jet, { ...mist, seed: 43 }] },
      states,
      start: 4,
    }),
    4.625,
  );

  TestValidator.predicate(
    "the film cue starts the zero-step emitters and the final step excludes its end",
    prepared.start === 4 &&
      prepared.end === 5 &&
      prepared.at(3.999) === null &&
      prepared.at(5) === null &&
      first.step === 0 &&
      at(prepared, 4.999).step === 7 &&
      at(prepared, 4.6249).step === 4 &&
      middle.step === 5 &&
      middle.time === 0.625 &&
      first.particles.length === 2 &&
      first.particles.every(
        (particle): boolean =>
          particle.index === 0 &&
          particle.ageRatio === 0 &&
          vclose(particle.position, { x: 4, y: 5.75, z: -2 }, 1e-12),
      ),
  );

  const nearJet: IAutoMovieFluidSprayParticle[] = middle.particles.filter(
    ({ spray }): boolean => spray === "jet",
  );
  const farJet: IAutoMovieFluidSprayParticle[] = away.particles.filter(
    ({ spray }): boolean => spray === "jet",
  );
  TestValidator.equals(
    "near cap keeps the two newest launches",
    nearJet.map(({ index }): number => index),
    [4, 5],
  );
  TestValidator.equals(
    "far thinning drops odd launches and the expired one",
    farJet.map(({ index }): number => index),
    [2, 4],
  );
  // Area 8 receives 2 m³/s for five 1/8 s steps. Its free surface is 5.90625 m.
  // At age 1/8 s, the vertical term is 3/8 − 4/64 = 0.3125 m.
  TestValidator.predicate(
    "ballistic heights start at the solved cell surface",
    vclose(nearJet[0]!.position, { x: 4, y: 6.21875, z: -2 }, 1e-12) &&
      nclose(nearJet[0]!.ageRatio, 0.25, 1e-12) &&
      vclose(nearJet[1]!.position, { x: 4, y: 5.90625, z: -2 }, 1e-12) &&
      vclose(farJet[0]!.position, { x: 4, y: 6.46875, z: -2 }, 1e-12) &&
      nclose(farJet[0]!.ageRatio, 0.75, 1e-12),
  );
  const mistPosition: IAutoMovieFluidSprayParticle["position"] = mistAt(
    middle,
  ).position;
  TestValidator.predicate(
    "seeded motion repeats after a reverse seek and changes with the emitter seed",
    middle.particles !== replay.particles &&
      vclose(mistPosition, mistAt(replay).position, 0) &&
      !vclose(mistPosition, mistAt(other).position, 1e-6),
  );

  rejects(
    { domain: { ...domain, sprays: [{ ...jet, column: 1 }] }, states, start: 4 },
    "$input.domain.sprays[0].column",
  );
  rejects(
    { domain, states: [{ ...states[0]!, domain: "other" }], start: 4 },
    "$input.states[0].domain",
  );
  rejects(
    { domain, states: [states[0]!, states[2]!], start: 4 },
    "$input.states[1]",
  );
  rejects(
    { domain, states: [{ ...states[0]!, depth: [] }], start: 4 },
    "$input.states[0].depth",
  );
  rejects({ domain, states: [], start: 4 }, "$input.states");
  rejects({ domain, states, start: Number.MAX_SAFE_INTEGER }, "$input.start");
}

function mistAt(sample: IAutoMovieFluidSpraySample): IAutoMovieFluidSprayParticle {
  return sample.particles.find(({ spray }): boolean => spray === "mist")!;
}

function prepare(
  props: AutoMovieMotionWave.ISpray,
): AutoMovieMotionWave.IPreparedSpray {
  const result: ReturnType<typeof AutoMovieMotionWave.spray> =
    AutoMovieMotionWave.spray(props);
  if (!result.success) throw new Error(JSON.stringify(result.violations));
  return result.value;
}

function at(
  prepared: AutoMovieMotionWave.IPreparedSpray,
  time: number,
  distance?: number,
): IAutoMovieFluidSpraySample {
  const sample: IAutoMovieFluidSpraySample | null = prepared.at(time, distance);
  if (sample === null) throw new Error(`Expected active spray at ${time}`);
  return sample;
}

function rejects(props: AutoMovieMotionWave.ISpray, path: string): void {
  const result: ReturnType<typeof AutoMovieMotionWave.spray> =
    AutoMovieMotionWave.spray(props);
  TestValidator.predicate(
    path,
    !result.success && result.violations.some((entry): boolean => entry.path === path),
  );
}
