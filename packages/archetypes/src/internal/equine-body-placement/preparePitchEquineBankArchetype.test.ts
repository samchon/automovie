import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeEquineBank } from "../../animals/AutoMovieArchetypeEquineBank";
import { preparePitchEquineBankArchetype } from "./preparePitchEquineBankArchetype";
import { prepareShareEquineBankArchetype } from "./prepareShareEquineBankArchetype";

describe("preparePitchEquineBankArchetype", (): void => {
  const windows: AutoMovieArchetypeEquineBank.IWindow[] = [
    { from: 1, to: 4, entry: 1, exit: 0.5, sit: 20 },
    { from: 6, to: 8, entry: 0.5, exit: 0.5, sit: 10 },
  ];
  const pitch = preparePitchEquineBankArchetype(windows);
  const share = prepareShareEquineBankArchetype(windows);

  test("sits back, nose up, by each slide's own sit at its blended share", (): void => {
    for (const t of [1.5, 2, 3.75, 6.25, 7]) {
      const sit: number = t < 5 ? 20 : 10;
      assert.ok(Math.abs(pitch(t) - -sit * share(t)) <= 1e-12, `${t} s`);
    }
    assert.equal(pitch(2.5), -20);
    assert.equal(pitch(7), -10);
  });

  test("stands level outside every slide and at its ends", (): void => {
    // A slide's own end reads a sit of zero share, which may be signed.
    for (const t of [0, 1, 4, 5, 6, 8, 9]) assert.ok(pitch(t) === 0, `${t} s`);
  });
});
