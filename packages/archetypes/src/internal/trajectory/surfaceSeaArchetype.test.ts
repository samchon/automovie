import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeSea } from "../../core/AutoMovieArchetypeSea";
import { surfaceSeaArchetype } from "./surfaceSeaArchetype";

test("freezes the surface at one instant as a ground height field", (): void => {
  const sea: AutoMovieArchetypeSea.ISea = {
    heading: 0,
    components: [],
    crest: 1,
    steepest: 1,
    elevation: (x: number, z: number, seconds: number): number => x - 2 * z + 10 * seconds,
    slope: (): { x: number; z: number } => ({ x: 1, z: -2 }),
  };
  const ground = surfaceSeaArchetype(sea, 0.5);
  assert.equal(ground.height(0, 0), 5);
  assert.equal(ground.height(3, 1), 6);
  assert.equal(surfaceSeaArchetype(sea, 2).height(3, 1), 21);
});
