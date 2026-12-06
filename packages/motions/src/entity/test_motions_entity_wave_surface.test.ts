import { AutoMovieEngineFluid } from "@automovie/engine";
import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidState,
  IAutoMovieFluidSurface,
} from "@automovie/interface";
import { AutoMovieMotionWave } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { exactArray } from "../../../../test/src/support/motions/exactArray";
import { fluidDomain } from "../../../../test/src/support/motions/fluidDomain";
import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * A placed fluid patch publishes the drawable surface of its owned step.
 *
 * Scenarios:
 * 1. A dry first step has no drawable geometry. Uniform inflow wets the
 *    quad at the next film key with measured world heights and bounds.
 * 2. Out-of-order reads match the direct Engine geometry for every attribute.
 *    Repeated reads own their mesh arrays and share the spray clock. The
 *    surface is absent outside the half-open window.
 * 3. A truncated face layout or a history beyond its step budget is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes active dry water, later wet water, and a malformed history.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the placed mesh at and around film keys, compares every attribute with the direct Engine projection and checks ownership across repeated reads.
 * @evidence contracts/development/testing.md#independent-expectations Divides uniform inflow over one step by the authored cell area and derives the bounds from the outer cell centres.
 */
export function test_motions_entity_wave_surface(): void {
  const domain: IAutoMovieFluidDomain = fluidDomain({
    grid: {
      columns: 2,
      rows: 2,
      cellX: 2,
      cellZ: 4,
      origin: { x: 3, y: 5, z: -4 },
    },
    bed: [0.5, 0.5, 0.5, 0.5],
    depth: [0, 0, 0, 0],
    solid: [false, false, false, false],
    sources: Array.from({ length: 4 }, (_, cell) => ({
      id: `feed-${cell}`,
      row: Math.floor(cell / 2),
      column: cell % 2,
      flowRate: 2,
      start: 0,
      end: null,
    })),
  });
  const states: IAutoMovieFluidState[] = [0, 1, 2].map((step) =>
    AutoMovieEngineFluid.simulateFluidDomain(domain, step),
  );
  const props: AutoMovieMotionWave.ISpray = { domain, states, start: 4 };
  const result: ReturnType<typeof AutoMovieMotionWave.spray> =
    AutoMovieMotionWave.spray(props);
  if (!result.success) throw new Error(JSON.stringify(result.violations));
  const prepared: AutoMovieMotionWave.IPreparedSpray = result.value;

  const later: IAutoMovieFluidSurface = read(4.25);
  const dry: IAutoMovieFluidSurface = read(4.1249);
  const wet: IAutoMovieFluidSurface = read(4.125);
  const replay: IAutoMovieFluidSurface = read(4.25);
  TestValidator.predicate(
    "an active dry step has no drawable quad or drawn bounds",
    dry.step === 0 && dry.mesh.indices?.length === 0 && dry.bounds === null,
  );

  // An eighth of a second at 2 m³/s raises each 8 m² cell by 1/32 m.
  const positions: readonly number[] = [
    4, 5.53125, -2, 6, 5.53125, -2, 4, 5.53125, 2, 6, 5.53125, 2,
  ];
  TestValidator.predicate(
    "the wet quad projects cell centres and solved elevations in world metres",
    wet.step === 1 &&
      wet.mesh.indices !== null &&
      exactArray(wet.mesh.indices, [0, 2, 1, 1, 2, 3]) &&
      wet.mesh.positions.length === positions.length &&
      wet.mesh.positions.every(
        (value, index): boolean => nclose(value, positions[index]!, 1e-12),
      ) &&
      wet.bounds !== null &&
      vclose(wet.bounds.min, { x: 4, y: 5.53125, z: -2 }, 1e-12) &&
      vclose(wet.bounds.max, { x: 6, y: 5.53125, z: 2 }, 1e-12),
  );
  TestValidator.predicate(
    "reverse seeks retain the final step and both outputs agree at its opening",
    later.step === 2 &&
      later.bounds !== null &&
      nclose(later.bounds.min.y, 5.5625, 1e-12) &&
      prepared.at(4.25)?.step === 2 &&
      prepared.surface(3.999) === null &&
      prepared.surface(4.375) === null,
  );
  for (const [step, sample] of [
    [2, later],
    [0, dry],
    [1, wet],
    [2, replay],
  ] as const) {
    const direct: IAutoMovieFluidSurface =
      AutoMovieEngineFluid.fluidSurfaceGeometry({
        domain,
        state: states[step]!,
      });
    TestValidator.predicate(
      `the placed mesh has the direct Engine attributes for step ${step}`,
      sample.domain === direct.domain &&
        sample.step === direct.step &&
        sample.mesh.skin === direct.mesh.skin &&
        exactArray(sample.mesh.positions, direct.mesh.positions) &&
        sample.mesh.normals !== null &&
        direct.mesh.normals !== null &&
        exactArray(sample.mesh.normals, direct.mesh.normals) &&
        sample.mesh.uvs !== null &&
        direct.mesh.uvs !== null &&
        exactArray(sample.mesh.uvs, direct.mesh.uvs) &&
        sample.mesh.indices !== null &&
        direct.mesh.indices !== null &&
        exactArray(sample.mesh.indices, direct.mesh.indices) &&
        exactArray(sample.flow, direct.flow) &&
        (sample.bounds === null || direct.bounds === null
          ? sample.bounds === direct.bounds
          : vclose(sample.bounds.min, direct.bounds.min, 0) &&
            vclose(sample.bounds.max, direct.bounds.max, 0)),
    );
  }
  TestValidator.predicate(
    "each repeat read owns every mesh array and the drawn bounds",
    replay.mesh.positions !== later.mesh.positions &&
      replay.mesh.normals !== later.mesh.normals &&
      replay.mesh.uvs !== later.mesh.uvs &&
      replay.mesh.indices !== later.mesh.indices &&
      replay.flow !== later.flow &&
      replay.bounds !== later.bounds,
  );

  rejects(
    { ...props, states: [{ ...states[0]!, velocityX: [] }] },
    "$input.states[0].velocityX",
  );
  rejects(
    { ...props, states: [{ ...states[0]!, velocityZ: [] }] },
    "$input.states[0].velocityZ",
  );
  rejects(
    {
      ...props,
      domain: { ...domain, solver: { ...domain.solver, maxSteps: 1 } },
    },
    "$input.states",
  );

  function read(time: number): IAutoMovieFluidSurface {
    const surface: IAutoMovieFluidSurface | null = prepared.surface(time);
    if (surface === null) throw new Error(`Expected an active surface at ${time}`);
    return surface;
  }
}

function rejects(props: AutoMovieMotionWave.ISpray, path: string): void {
  const result: ReturnType<typeof AutoMovieMotionWave.spray> =
    AutoMovieMotionWave.spray(props);
  TestValidator.predicate(
    path,
    !result.success &&
      result.violations.some((entry): boolean => entry.path === path),
  );
}
