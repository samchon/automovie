import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeBandSweep } from "../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeWeaponLoop } from "./AutoMovieArchetypeWeaponLoop";

type Loop = Extract<ReturnType<typeof AutoMovieArchetypeWeaponLoop.create>, { success: true }>["value"];

const WALLS: string[] = ["wallFront", "wallBack", "wallLeft", "wallRight"];

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-12, `${label}: ${got}, ${wanted} expected`);
}

function out(loop: Loop, site: "socket" | "belt"): IAutoMovieVector3 {
  return AutoMovieGeometryQuaternion.rotateVector(loop.affordance(site).frame.rotation, { x: 0, y: 1, z: 0 });
}

/** The opening across between two opposite walls. */
function bore(loop: Loop, axis: "x" | "z"): number {
  const [low, high] = axis === "x" ? ["wallRight", "wallLeft"] : ["wallBack", "wallFront"];
  return archetypeExtent(loop, axis, [high!]).low - archetypeExtent(loop, axis, [low!]).high;
}

describe("AutoMovieArchetypeWeaponLoop", (): void => {
  test("rings a belt loop's read opening with four walls standing on the origin, under the strap to the belt", (): void => {
    // Rothco's two-ring baton holder: a 1.5 in ring.
    const loop: Loop = requireArchetypeFixture(AutoMovieArchetypeWeaponLoop.create({ kind: "belt", model: "rothco" }, 3));
    near(bore(loop, "x"), 1.5 * AutoMovieArchetypeUnits.INCH, "opening across X");
    near(bore(loop, "z"), 1.5 * AutoMovieArchetypeUnits.INCH, "opening across Z");
    const walls = archetypeExtent(loop, "y", WALLS);
    near(walls.low, 0, "walls on the origin");
    near(walls.size, loop.dimensions.length!, "walls' height");
    near(loop.body.mass, loop.dimensions.mass!, "mass");

    const socket = loop.affordance("socket").frame.translation;
    near(socket.x, 0, "socket x");
    near(socket.y, walls.high, "socket at the opening's top");
    near(socket.z, 0, "socket z");
    near(out(loop, "socket").y, 1, "socket faces up");

    const strap = { x: archetypeExtent(loop, "x", ["strap"]), y: archetypeExtent(loop, "y", ["strap"]) };
    near(strap.y.low, walls.high, "strap rises from the walls' top");
    near(strap.x.high, archetypeExtent(loop, "x", ["wallRight"]).low, "strap on the wearer's side of the walls");
    const belt = loop.affordance("belt");
    near(belt.frame.translation.x, strap.x.low, "belt on the strap's wearer face");
    near(belt.frame.translation.y, strap.y.high, "belt at the strap's top");
    near(out(loop, "belt").x, -1, "belt faces the wearer");
  });

  test("opens every back sleeve wider than the rules' greatest bat barrel", (): void => {
    assert.deepEqual(
      archetypeBandSweep(
        (["x", "z"] as const).map((axis) => ({
          name: `back sleeve opening across ${axis}`,
          // Official Baseball Rules 2024, 3.02(a): a bat is at most 2.61 in across.
          minimum: 2.61 * AutoMovieArchetypeUnits.INCH,
          maximum: Infinity,
          source: "Official Baseball Rules 2024, 3.02(a)",
          limit: true,
          tolerance: 0,
          measure: (seed: number): number =>
            bore(requireArchetypeFixture(AutoMovieArchetypeWeaponLoop.create({ kind: "back" }, seed)), axis),
        })),
      ),
      [],
    );
  });

  test("straps a back sleeve along its middle, inside its own length", (): void => {
    for (const seed of [0, 5, 9]) {
      const loop: Loop = requireArchetypeFixture(AutoMovieArchetypeWeaponLoop.create({ kind: "back" }, seed));
      const walls = archetypeExtent(loop, "y", WALLS);
      const strap = archetypeExtent(loop, "y", ["strap"]);
      near(archetypeExtent(loop, "y").high, walls.high, `${seed} nothing above the sleeve`);
      near((strap.low + strap.high) / 2, (walls.low + walls.high) / 2, `${seed} strap centred`);
      assert.ok(strap.low >= walls.low && strap.high <= walls.high, `${seed} strap inside the sleeve`);
      near(loop.affordance("belt").frame.translation.y, (walls.low + walls.high) / 2, `${seed} belt at the middle`);
      near(out(loop, "belt").x, -1, `${seed} belt faces the wearer`);
    }
  });
});
