import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeStageBladeProp } from "../../props/AutoMovieArchetypeStageBladeProp";
import { roundGuardStageBladeConstruction } from "./roundGuardStageBladeConstruction";
import { STAGE_BLADE_UNITS } from "./STAGE_BLADE_UNITS";

test("sets a guard disc of the guard radius from the grip's top up the guard depth", (): void => {
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeStageBladeProp.Affordance, AutoMovieArchetypeStageBladeProp.Dimension> =
    new AutoMovieArchetypeBuilder({
      name: "blade",
      material: "foam",
      draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeStageBladeProp.Dimension>("stageBladeProp", STAGE_BLADE_UNITS, undefined),
    });
  roundGuardStageBladeConstruction(builder, { length: 1, gripLength: 0.2, guardRadius: 0.05, guardDepth: 0.03, shaftRadius: 0.01 });
  const guard = builder.build(0.2).parts.find((part): boolean => part.id === "guard");
  if (guard?.geometry.type !== "primitive" || guard.geometry.shape.type !== "cylinder" || guard.transform === null) assert.fail("guard");
  assert.equal(guard.geometry.shape.radius, 0.05);
  assert.ok(Math.abs(guard.geometry.shape.height - 0.03) <= 1e-17);
  assert.ok(Math.abs(guard.transform.translation.y - 0.215) <= 1e-16);
});
