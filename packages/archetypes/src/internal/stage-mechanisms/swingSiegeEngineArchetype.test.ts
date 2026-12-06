import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createSiegeEngineArchetype } from "./createSiegeEngineArchetype";
import { pendulumSiegeArm } from "./pendulumSiegeArm";
import { swingSiegeEngineArchetype } from "./swingSiegeEngineArchetype";

test("releases the arm from its cocked travel below rest and launches at the release travel", (): void => {
  for (const kind of ["trebuchet", "mangonel"] satisfies ("trebuchet" | "mangonel")[]) {
    const engine = createSiegeEngineArchetype({ kind }, 1);
    const { cocked, release } = engine.dimensions;
    assert.ok(cocked !== undefined && release !== undefined);
    const track = swingSiegeEngineArchetype(engine, 2.5);
    assert.equal(track.link, "arm");
    assert.equal(track.launch, release);
    assert.ok(track.profile.type === "pendulum");
    assert.equal(track.profile.release, -cocked);
    assert.equal(track.profile.start, 2.5);
    assert.deepEqual(track.profile.pendulum, pendulumSiegeArm(engine.dimensions));
  }
});
