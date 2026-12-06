import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineMotionChain as Chain } from "../index";

describe("AutoMovieEngineMotionChain.wave", () => {
  test("travels through the prepared transverse envelope without resampling it", () => {
    const stations = [0, 1, 2.5, 4, 5];
    const amplitudes = [0, 0.2, 0.35, 0.1, 0.45];
    const queries: number[] = [];
    const built = Chain.wave({
      type: "transverse",
      links: [1, 1.5, 1.5, 1],
      wavelength: 4,
      frequency: 2,
      plane: { x: 0, y: 1, z: 0 },
      amplitude: (station: number): number => {
        queries.push(station);
        return amplitudes[stations.indexOf(station)]!;
      },
    });
    assert.ok(built.success);
    const wave = built.value;
    const tolerance = 1e-12;
    assert.ok(nclose(wave.speed, 8, tolerance));
    // Quarter phase at the head takes 1/8 s. The crest then travels at 8 m/s.
    for (const [i, time] of [1 / 8, 1 / 4, 7 / 16, 5 / 8].entries()) {
      const y = amplitudes[i]!;
      const z = -stations[i]!;
      assert.ok(vclose(wave.at(time)[i]!.position, { x: 0, y, z }, tolerance));
      assert.ok(
        vclose(wave.at(time + 1 / 4)[i]!.position, { x: 0, y: -y, z }, tolerance),
      );
    }
    assert.ok(nclose(wave.stretch(3 / 4)[3]!, Math.hypot(1, 0.45), tolerance));
    assert.ok(nclose(wave.stretch(7 / 8)[3]!, Math.hypot(1, 0.1), tolerance));
    assert.deepEqual(queries, stations);
  });
});
