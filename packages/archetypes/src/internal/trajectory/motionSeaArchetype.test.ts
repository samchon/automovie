import type { IAutoMovieTransform } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeSea } from "../../core/AutoMovieArchetypeSea";
import { motionSeaArchetype } from "./motionSeaArchetype";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `Expected ${expected}, got ${actual}`);
}

/** A surface rising 1 in 2 toward +X and 1 in 4 toward -Z, lifted by t. */
const PLANE: AutoMovieArchetypeSea.ISea = {
  heading: 0,
  components: [],
  crest: 4,
  steepest: Math.sqrt(5) / 4,
  elevation: (x: number, z: number, seconds: number): number => x / 2 - z / 4 + seconds,
  slope: (): { x: number; z: number } => ({ x: 0.5, z: -0.25 }),
};

function deck(rotation: IAutoMovieTransform["rotation"]): IAutoMovieTransform {
  return { translation: { x: 2, y: 0, z: 4 }, rotation, scale: { x: 1, y: 1, z: 1 } };
}

test("reads heave at the deck and splits the slope along its bow and beam", (): void => {
  // Unturned: the bow (+Z) climbs -1/4, the beam (+X) climbs 1/2.
  const straight: AutoMovieArchetypeSea.IMotion = motionSeaArchetype(PLANE, deck({ x: 0, y: 0, z: 0, w: 1 }), 3);
  near(straight.heave, 3);
  near(straight.pitch, Math.atan(-0.25));
  near(straight.roll, Math.atan2(0.5, Math.hypot(1, -0.25)));
  // A quarter turn about +Y points the bow at +X and the beam at -Z.
  const turned: AutoMovieArchetypeSea.IMotion = motionSeaArchetype(
    PLANE,
    deck({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }),
    3,
  );
  near(turned.pitch, Math.atan(0.5));
  near(turned.roll, Math.atan2(0.25, Math.hypot(1, 0.5)));
});

test("stays level on calm water", (): void => {
  const calm: AutoMovieArchetypeSea.ISea = {
    ...PLANE,
    elevation: (): number => 0,
    slope: (): { x: number; z: number } => ({ x: 0, z: 0 }),
  };
  assert.deepEqual(motionSeaArchetype(calm, deck({ x: 0, y: 0, z: 0, w: 1 }), 9), { heave: 0, pitch: 0, roll: 0 });
});
