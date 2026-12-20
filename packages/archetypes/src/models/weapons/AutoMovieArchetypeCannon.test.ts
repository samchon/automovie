import { AutoMovieCoreModelValidation } from "@automovie/core";
import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeCannon } from "./AutoMovieArchetypeCannon";

type Gun = AutoMovieArchetype<AutoMovieArchetypeCannon.Affordance, AutoMovieArchetypeCannon.Dimension>;

const POUND: number = 0.45359237;
const INCH: number = 0.0254;

function near(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, ${expected} expected`);
}

test("weighs each mortar as its piece and its bed", (): void => {
  for (const [model, pounds] of [["siege10", 1852 + 1830], ["coehorn24", 164 + 132]] as const)
    near(requireArchetypeFixture(AutoMovieArchetypeCannon.create({ kind: "mortar", model })).body.mass, pounds * POUND, model);
});

describe("the 6-pdr field gun against the 1862 Ordnance Manual", (): void => {
  /** Its tube is 34.91 in from the trunnions to the muzzle's face (p. 19). */
  const TUBE: number = 34.91 * INCH;

  /** Its base ring lies behind the trunnions by the rest of the 60 in from the ring to the face. */
  const BEHIND: number = 60 * INCH - TUBE;

  /** Half its base ring's 10.3 in diameter. */
  const RING: number = (10.3 / 2) * INCH;

  /** Mordecai's mountain howitzer screw, ten threads to the inch, borrowed. */
  const PITCH: number = INCH / 10;

  const gun = (): Gun => requireArchetypeFixture(AutoMovieArchetypeCannon.create({ kind: "fieldGun" }));

  test("stands the trunnions 43.1 in up and 0.5 in behind the axle on 57 in wheels 60 in apart, weighing piece and carriage", (): void => {
    const trunnions = gun().affordance("elevation").frame.translation;
    near(trunnions.y, 43.1 * INCH, "trunnions' height");
    near(trunnions.z, -0.5 * INCH, "trunnions behind the axle");
    near(archetypeExtent(gun(), "y", ["wheel-left/disc"]).size, 57 * INCH, "wheel height");
    near(gun().affordance("leftSpin").frame.translation.x - gun().affordance("rightSpin").frame.translation.x, 60 * INCH, "track");
    near(gun().body.mass, (884 + 900) * POUND, "weight");
  });

  test("agrees with the carriage's table and the tube's on where the muzzle stands, the trail behind on the ground", (): void => {
    const front: number = archetypeExtent(gun(), "z", ["wheel-left/disc"]).high;
    const muzzle: number = gun().affordance("muzzle").frame.translation.z;
    near(muzzle - front, 5.91 * INCH, "muzzle ahead of the wheels (p. 74)");
    near(muzzle, TUBE - 0.5 * INCH, "muzzle by the tube's table");
    near(front - archetypeExtent(gun(), "z", ["trail"]).low, 116.6 * INCH, "trail's end");
    near(archetypeExtent(gun(), "y", ["stock"]).low, 0, "stock on the ground");
  });

  test("bores the vent through the breech's top at 80 degrees to the axis, a quarter bore above the bore's bottom", (): void => {
    const vent = gun().affordance("vent");
    const lean: number = (80 * Math.PI) / 180;
    near(vent.frame.translation.y, (43.1 + 10.3 / 2) * INCH, "on the breech's top");
    near(vent.frame.translation.z, (34.91 - 0.5 - 57.5 + 3.67 / 4 - (10.3 / 2 - 3.67 / 2) / Math.tan(lean)) * INCH, "orifice");
    const out: IAutoMovieVector3 = AutoMovieGeometryTransform.axis(vent.frame, "y");
    near(out.y, Math.sin(lean), "leans up");
    near(out.z, -Math.cos(lean), "leans to the rear");
  });

  test("raises the muzzle about the trunnions from 8 degrees down to 12 up, and no further (p. 74)", (): void => {
    const level: number = gun().affordance("muzzle").frame.translation.y;
    const height = (elevation: number): number => requireArchetypeFixture(gun().articulate({ elevation })).affordance("muzzle").frame.translation.y;
    near(height(12) - level, TUBE * Math.sin((12 * Math.PI) / 180), "raised");
    near(level - height(-8), TUBE * Math.sin((8 * Math.PI) / 180), "lowered");
    for (const beyond of [13, -9]) assertArchetypeRefused(gun().articulate({ elevation: beyond }), {}, `${beyond}`);
  });

  test("keeps the screw's head under the base ring at every whole degree, a turn sinking it a tenth of an inch", (): void => {
    const top0: number = archetypeExtent(gun(), "y", ["screw"]).high;
    for (let degrees: number = -8; degrees <= 12; degrees++) {
      const turn: number = (degrees * Math.PI) / 180;
      const sunk: number = BEHIND * Math.sin(turn) - RING * (1 - Math.cos(turn));
      const posed: Gun = requireArchetypeFixture(gun().articulate({ elevation: degrees }));
      assert.ok(Math.abs(top0 - archetypeExtent(posed, "y", ["screw"]).high - sunk) <= 1e-6, `${degrees}: the head misses the ring`);
      assert.ok(Math.abs((requireArchetypeFixture(posed.travel("screw")) / 360) * PITCH - sunk) <= 1e-6, `${degrees}: the handle's turns`);
      assert.ok(AutoMovieCoreModelValidation.validateModel({ model: posed }).success, `${degrees}: refused pose`);
    }
  });

  test("closes the breech from behind with the cascabel, the base ring 60 in from the muzzle's face (p. 19)", (): void => {
    const breech = archetypeExtent(gun(), "z", ["tube/breech"]);
    const cascabel = archetypeExtent(gun(), "z", ["tube/cascabel"]);
    near(cascabel.high, breech.low, "cascabel against the base ring");
    near(gun().affordance("muzzle").frame.translation.z - breech.low, 60 * INCH, "ring to face");
  });

  test("sets every wheel's spokes on its outer face, the one away from the carriage", (): void => {
    for (const wheel of ["wheel-left", "wheel-right"]) {
      const disc = archetypeExtent(gun(), "x", [`${wheel}/disc`]);
      const spokes: string[] = gun()
        .shapes()
        .map((shape): string => shape.id)
        .filter((id: string): boolean => id.startsWith(`${wheel}/spoke-`));
      assert.ok(spokes.length > 0, `${wheel} has spokes`);
      const span = archetypeExtent(gun(), "x", spokes);
      if (disc.low > 0) near(span.low, disc.high, `${wheel} spokes on the outer face`);
      else near(span.high, disc.low, `${wheel} spokes on the outer face`);
    }
  });

  test("draws the lanyard 12 ft behind the primer and refuses driving the screw and the elevation together", (): void => {
    const primer = gun().affordance("primer").frame.translation;
    const lanyard = gun().affordance("lanyard").frame.translation;
    near(primer.z - lanyard.z, 144 * INCH, "lanyard");
    assertArchetypeRefused(gun().articulate({ screw: 0, elevation: 1 }), {});
  });
});
