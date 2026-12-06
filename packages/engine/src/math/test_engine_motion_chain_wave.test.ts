import {
  AutoMovieEngineMotionChain,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pin the in-place wave's local frames, length ratios and rates.
 *
 * Scenarios:
 *
 * 1. A sampled transverse sine passes its quarter-wave tests and differentiates.
 * 2. A midpoint serpenoid has a 30-degree rigid leading link and analytic rate.
 * 3. Zero strain leaves peristaltic geometry at rest.
 * 4. Refusals report the invalid wavelength, geometry, envelope or strain.
 */
export function test_engine_motion_chain_wave(): void {
  const side: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const args = { links: [1, 1], wavelength: 4, frequency: 2, plane: side };
  const wave = AutoMovieEngineMotionChain.wave;
  const transverse = {
    ...args,
    type: "transverse" as const,
    amplitude: (distance: number): number => distance / 4,
  };
  const transverseResult = wave(transverse);
  if (!transverseResult.success) throw new Error(transverseResult.fix);
  const fish = transverseResult.value;
  const quarter: number = 1 / 8;
  TestValidator.predicate(
    "2 Hz and 4 m give 8 m/s phase propagation",
    () =>
      fish.speed === 8 &&
      fish.advance === 0 &&
      vclose(fish.at(0)[1]!.position, { x: -0.25, y: 0, z: -1 }, 1e-12) &&
      vclose(fish.at(quarter)[1]!.position, { x: 0, y: 0, z: -1 }, 1e-12) &&
      vclose(fish.rate(quarter)[1]!, { x: Math.PI, y: 0, z: 0 }, 1e-12) &&
      nclose(fish.stretch(0)[0]!, Math.sqrt(17) / 4, 1e-12) &&
      vclose(
        AutoMovieEngineQuaternion.rotateVector(
          fish.at(0)[0]!.rotation,
          forward,
        ),
        { x: 1 / Math.sqrt(17), y: 0, z: 4 / Math.sqrt(17) },
        1e-12,
      ),
  );
  const reverse = wave({ ...transverse, frequency: -2 });
  TestValidator.predicate(
    "negative frequency moves the wave toward the head",
    () =>
      reverse.success &&
      reverse.value.speed === -8 &&
      vclose(
        reverse.value.rate(quarter)[1]!,
        { x: Math.PI, y: 0, z: 0 },
        1e-12,
      ),
  );

  const serpenoid = {
    ...args,
    type: "serpenoid" as const,
    winding: 30,
    phase: 1 / 8,
  };
  const serpenoidResult = wave(serpenoid);
  if (!serpenoidResult.success) throw new Error(serpenoidResult.fix);
  const snake = serpenoidResult.value;
  const expectedHeading: IAutoMovieVector3 = {
    x: 0.5,
    y: 0,
    z: Math.sqrt(3) / 2,
  };
  TestValidator.predicate(
    "rigid serpenoid links and summed velocity",
    () =>
      vclose(
        AutoMovieEngineQuaternion.rotateVector(
          snake.at(0)[0]!.rotation,
          forward,
        ),
        expectedHeading,
        1e-12,
      ) &&
      vclose(
        snake.at(0)[1]!.position,
        { x: -0.5, y: 0, z: -Math.sqrt(3) / 2 },
        1e-12,
      ) &&
      snake.stretch(quarter).every((ratio) => ratio === 1) &&
      vclose(
        snake.rate(quarter)[1]!,
        { x: (2 * Math.PI * Math.PI) / 3, y: 0, z: 0 },
        1e-12,
      ),
  );
  snake.at(quarter);
  TestValidator.predicate("link frame is unchanged by another read", () =>
    vclose(
      snake.at(0)[1]!.position,
      { x: -0.5, y: 0, z: -Math.sqrt(3) / 2 },
      1e-12,
    ),
  );

  const rest = wave({ ...args, type: "peristaltic", strain: 0, duty: 0.2 });
  TestValidator.predicate(
    "zero strain stays at rest",
    () =>
      rest.success &&
      rest.value.advance === 0 &&
      vclose(rest.value.at(3)[1]!.position, { x: 0, y: 0, z: -1 }, 0) &&
      vclose(rest.value.rate(3)[1]!, { x: 0, y: 0, z: 0 }, 0) &&
      rest.value.stretch(3)[1] === 1,
  );

  const links = wave({ ...transverse, links: [1, 0] });
  const wavelength = wave({ ...transverse, wavelength: 0 });
  const plane = wave({ ...transverse, plane: forward });
  const envelope = wave({ ...transverse, amplitude: () => 1 });
  const fold = wave({ ...serpenoid, wavelength: 2, winding: 100 });
  const strain = wave({ ...args, type: "peristaltic", strain: 1, duty: 0.2 });
  TestValidator.predicate(
    "typed refusals name the failing input",
    () =>
      !links.success &&
      links.type === "links" &&
      links.axis === "links[1]" &&
      !wavelength.success &&
      wavelength.type === "wavelength" &&
      wavelength.value === 0 &&
      !plane.success &&
      plane.type === "plane" &&
      plane.value === 0 &&
      !envelope.success &&
      envelope.type === "amplitude" &&
      envelope.axis === "amplitude" &&
      envelope.value === 1 &&
      !fold.success &&
      fold.type === "amplitude" &&
      fold.axis === "winding" &&
      fold.value === 100 &&
      !strain.success &&
      strain.type === "amplitude" &&
      strain.axis === "strain" &&
      strain.value === 1,
  );
}
