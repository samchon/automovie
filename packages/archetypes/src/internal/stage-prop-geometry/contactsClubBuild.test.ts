import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeClub } from "../../weapons/AutoMovieArchetypeClub";
import { CLUB_BUILD_UNITS } from "./CLUB_BUILD_UNITS";
import { contactsClubBuild } from "./contactsClubBuild";

const INCH: number = 0.0254;

function club() {
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeClub.Affordance, AutoMovieArchetypeClub.Dimension> =
    new AutoMovieArchetypeBuilder({
      name: "club",
      material: "wood",
      draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeClub.Dimension>("club", CLUB_BUILD_UNITS, undefined),
    });
  builder.rod("shaft", 0.02, { x: 0, y: 0, z: 0 }, { x: 0, y: 0.8, z: 0 });
  contactsClubBuild(builder, 0.8, 0.03, 0.012, 0.15, 0.2, "two-hand");
  return builder.build(1);
}

test("holds the grip on the axis at its middle, as wide as the held section and as long as the span", (): void => {
  const grip = club().affordance("grip");
  assert.deepEqual(grip.frame.translation, { x: 0, y: 0.15, z: 0 });
  assert.equal(grip.aperture, 0.024);
  assert.equal(grip.length, 0.2);
  assert.equal(grip.grip, "two-hand");
  assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: -1 }, 1e-12));
  assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(grip.frame.rotation, { x: 1, y: 0, z: 0 }), { x: 0, y: 1, z: 0 }, 1e-12));
});

test("puts the strike on the front surface 5.5 in below the end, facing +Z", (): void => {
  const strike = club().affordance("strike");
  assert.ok(vclose(strike.frame.translation, { x: 0, y: 0.8 - 5.5 * INCH, z: 0.03 }, 1e-15));
  assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(strike.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 }, 1e-12));
});
