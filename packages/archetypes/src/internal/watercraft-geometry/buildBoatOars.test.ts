import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";
import { BOAT_RECIPE_UNITS } from "./BOAT_RECIPE_UNITS";
import { buildBoatOars } from "./buildBoatOars";

type Boat = ReturnType<AutoMovieArchetypeBuilder<AutoMovieArchetypeBoat.Affordance, AutoMovieArchetypeBoat.Dimension>["build"]>;

/**
 * Oars for a 1.4 m beam boat, 0.42 m deep on a 0.18 m draft: the locks 0.05 m
 * over the 0.24 m gunwale, each oar 0.7508 m inboard and 25/7 of that long.
 */
function oars(): Boat {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeBoat.Affordance, AutoMovieArchetypeBoat.Dimension>({
    id: "boat",
    name: "rowboat",
    material: "composite",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeBoat.Dimension>("boat", BOAT_RECIPE_UNITS, undefined),
  });
  buildBoatOars(builder, { beam: 1.4, depth: 0.42, draft: 0.18, bladeLength: 0.55, bladeWidth: 0.16 });
  return builder.build(100);
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

function nearVector(actual: IAutoMovieVector3, x: number, y: number, z: number): void {
  near(actual.x, x);
  near(actual.y, y);
  near(actual.z, z);
}

function centre(boat: Boat, id: string): IAutoMovieVector3 {
  const part: IAutoMovieModelPart | undefined = boat.parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  );
  assert.ok(part !== undefined && part.transform !== null, `${id} is placed`);
  return part.transform.translation;
}

describe("buildBoatOars", (): void => {
  test("ships each oar in a lock at the half span, 0.05 m over the gunwale", (): void => {
    const boat: Boat = oars();
    for (const [side, sign] of [["left", 1], ["right", -1]] satisfies ["left" | "right", number][]) {
      const lock: IAutoMovieAffordance = boat.affordance(`${side}Oarlock`);
      assert.equal(lock.kind, "wheel");
      nearVector(lock.frame.translation, sign * 0.7, 0.29, 0);
      nearVector(AutoMovieArchetypeFrame.axis(lock.frame, "y"), 0, -sign, 0);
    }
  });

  test("lays the blade's middle and the grip on one loom through the lock, on either side of it", (): void => {
    const boat: Boat = oars();
    const inboard: number = 0.7 + 0.0508;
    const outboard: number = (inboard * 18) / 7;
    for (const [side, sign] of [["left", 1], ["right", -1]] satisfies ["left" | "right", number][]) {
      const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.create(sign * 0.7, 0.29, 0);
      const blade: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(centre(boat, `blade-${side}`), pivot);
      const handle: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        boat.affordance(`${side}Handle`).frame.translation,
        pivot,
      );
      near(AutoMovieEngineVector3.length(blade), outboard - 0.55 / 2);
      near(AutoMovieEngineVector3.length(handle), inboard - 0.12 / 2);
      near(blade.z, 0);
      near(handle.z, 0);
      near(blade.x * handle.y - blade.y * handle.x, 0);
      assert.ok(sign * blade.x > 0 && blade.y < 0, "the blade reaches out and down");
    }
  });

  test("rests the blade's upper root corner on the waterline", (): void => {
    const boat: Boat = oars();
    const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.create(0.7, 0.29, 0);
    const out: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(centre(boat, "blade-left"), pivot),
    );
    const root: number = ((0.7 + 0.0508) * 18) / 7 - 0.55;
    // The upper corner stands half the blade's width above the loom, square to it.
    near(pivot.y + root * out.y + 0.08 * out.x, 0);
  });

  test("hinges each oar on its lock, lifting loom, grip and blade to the clearance angle", (): void => {
    const boat: Boat = oars();
    for (const side of ["left", "right"] satisfies ("left" | "right")[]) {
      const oar: IAutoMovieAffordance = boat.affordance(`${side}Oar`);
      assert.equal(oar.kind, "hinge");
      assert.equal(oar.rides, `${side}Oarlock`);
      assert.deepEqual(oar.parts, [`oar-${side}`, `grip-${side}`, `blade-${side}`]);
      assert.equal(boat.affordance(`${side}Handle`).rides, `${side}Oar`);
    }
  });

  test("lifts the blade's lower tip corner 0.1 m clear of the water over the hinge's travel", (): void => {
    const boat: Boat = oars();
    const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.create(0.7, 0.29, 0);
    const out: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(centre(boat, "blade-left"), pivot);
    const travel: number | undefined = boat.affordance("leftOar").travel;
    assert.ok(travel !== undefined, "the hinge states its travel");
    const angle: number = Math.atan2(-out.y, out.x) - (travel * Math.PI) / 180;
    const outboard: number = ((0.7 + 0.0508) * 18) / 7;
    near(0.29 - outboard * Math.sin(angle) - 0.08 * Math.cos(angle), 0.1);
  });
});
