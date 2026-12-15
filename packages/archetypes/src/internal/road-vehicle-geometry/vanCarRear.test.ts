import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "@automovie/core";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createCarArchetype } from "./createCarArchetype";
import { CAR_RECIPE_UNITS } from "./CAR_RECIPE_UNITS";
import { layoutCarBody } from "./layoutCarBody";
import { vanCarRear } from "./vanCarRear";

type Rear = ReturnType<AutoMovieArchetypeBuilder<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension>["build"]>;

/** A reference van body. */
const VAN: Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>> = {
  wheelbase: 2.8,
  length: 4.8,
  width: 1.8,
  height: 2,
  seatHeight: 0.27,
  sideStep: 0.42,
  loadLength: 2.6,
  sideDoorWidth: 1,
  cargoFloor: 0.55,
};

function near(actual: number | undefined, expected: number, label: string = "value"): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-9, `${label}: ${actual} is not ${expected}`);
}

function nearVector(actual: IAutoMovieVector3, x: number, y: number, z: number): void {
  near(actual.x, x);
  near(actual.y, y);
  near(actual.z, z);
}

/** Check a box part's size and centre. */
function check(
  car: Rear,
  id: string,
  size: readonly [number, number, number],
  at: readonly [number, number, number],
): void {
  const part: IAutoMovieModelPart | undefined = car.parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  );
  assert.ok(part !== undefined, `${id} is built`);
  const { geometry, transform } = part;
  assert.ok(geometry.type === "primitive" && geometry.shape.type === "box", `${id} is a box`);
  assert.ok(transform !== null, `${id} is placed`);
  nearVector({ x: geometry.shape.width, y: geometry.shape.height, z: geometry.shape.depth }, ...size);
  nearVector(transform.translation, ...at);
}

describe("vanCarRear", (): void => {
  test("keeps both rear leaves on their own sides at first motion, in sequence and through full travel", (): void => {
    for (const model of ["transitL1", "transitL2"] as const) {
      const van: Rear = requireArchetypeFixture(createCarArchetype({ kind: "van", model }));
      const half: number = van.dimensions.width! / 2;
      const inside: number = archetypeExtent(van, "z", ["rear-door-left"]).high;
      const peak: number = Math.atan2(0.04, half) * 180 / Math.PI;
      for (const angle of [0, 0.01, 1, peak, 22.5, 45, 90, 135, 180]) {
        const pairs: [number, number][] = angle === 0
          ? [[0, 0]]
          : [[angle, 0], [0, angle], [angle, angle]];
        if (angle > 0 && angle < 45) pairs.push([angle, 45]);
        for (const [left, right] of pairs) {
          const posed = requireArchetypeFixture(van.articulate({
            cargoLeftDoor: left,
            cargoRightDoor: right,
          }));
          const shapes = posed.shapes();
          for (const [side, swing, handle] of [
            ["left", left, "cargoLeftDoorHandle"],
            ["right", right, "cargoRightDoorHandle"],
          ] as const) {
            const leaf: string = `rear-door-${side}`;
            const grip: string = `rear-door-handle-${side}`;
            const extent = archetypeExtent(shapes, "x", [leaf]);
            const seam: number = side === "left" ? extent.low : -extent.high;
            if (swing === 0) near(seam, 0, "closed meeting edge");
            else assert.ok(seam > 0, `${model} ${side} at ${swing}`);
            if (swing >= 90) near(seam, half, "unobstructed load opening");
            else assert.ok(archetypeExtent(shapes, "z", [leaf]).high <= inside + 1e-9);
            const at = posed.affordance(handle).frame.translation;
            for (const axis of ["x", "y", "z"] as const) {
              const rod = archetypeExtent(shapes, axis, [grip]);
              near((rod.high + rod.low) / 2, at[axis], "handle follows rod");
            }
            near(Math.hypot(Math.abs(at.x) - half, at.z - inside),
              Math.hypot(half - 0.12, 0.07), "handle turns with panel");
          }
        }
      }
    }
  });

  test("keeps the sliding leaf outside the cargo floor and wall throughout its travel", (): void => {
    for (const model of ["transitL1", "transitL2"] as const)
      for (const drive of ["left", "right"] as const)
        for (const [sideStep, cargoFloor] of [[0.393, 0.593], [0.435, 0.575]] as const) {
          const van: Rear = requireArchetypeFixture(createCarArchetype({
            kind: "van", model, drive, sideStep, cargoFloor,
          }));
          const load = van.affordance("cargo");
          const rest = van.shapes();
          const wall = archetypeExtent(rest, "z", ["side-kerb-rear"]);
          const bulkhead: number = archetypeExtent(rest, "z", ["bulkhead"]).low;
          const rear: number = archetypeExtent(rest, "z", ["rear-door-left"]).high;
          near(load.frame.translation.z - load.depth! / 2, rear, "cargo rear");
          near(load.frame.translation.z + load.depth! / 2, bulkhead, "cargo front");
          near(load.depth!, van.dimensions.loadLength!, "clear load length");
          near(load.frame.translation.y, archetypeExtent(rest, "y", ["cargo-floor"]).high, "floor");
          near(archetypeExtent(rest, "y", ["side-kerb-rear"]).low, cargoFloor, "wall foot");
          const opening: number = bulkhead - wall.high;
          const aperture = van.affordance("slidingAperture");
          near(aperture.width, opening, "clear opening");
          near(aperture.frame.translation.z, (bulkhead + wall.high) / 2, "opening centre");
          const sill = archetypeExtent(rest, "y", ["sliding-sill"]);
          near(sill.high, sideStep, "step height");
          near(aperture.frame.translation.y, sill.high, "threshold");
          near(archetypeExtent(rest, "y", ["sliding-header"]).low, sill.high + aperture.height!, "lintel");
          near(archetypeExtent(rest, "y", ["sliding-header"]).high, van.dimensions.height!, "roof");
          near(archetypeExtent(rest, "z", ["cargo-floor-kerb"]).high, wall.high, "step ends at jamb");
          const deck = archetypeExtent(rest, "x", ["cargo-floor"]);
          near(drive === "left" ? deck.low : deck.high, (drive === "left" ? -1 : 1) * load.width! / 2, "step recess");
          const track = archetypeExtent(rest, "z", ["sliding-track"]);
          const guide: number = archetypeExtent(rest, "y", ["sliding-track"]).low;
          const side: string = drive === "left" ? "right" : "left";
          for (const share of [0, 0.5, 1]) {
            const posed = requireArchetypeFixture(van.articulate({
              slidingDoor: share * van.affordance("slidingDoor").travel!,
            })).shapes();
            const leaf = archetypeExtent(posed, "x", ["door-sliding"]);
            const panel = archetypeExtent(posed, "z", ["door-sliding"]);
            near(panel.high, bulkhead - share * opening, "leading edge");
            near(panel.low, wall.high - share * opening, "trailing edge");
            near(archetypeExtent(posed, "y", ["door-sliding"]).high, guide, "guide contact");
            near(archetypeExtent(posed, "y", ["door-sliding"]).low, sill.high, "door foot");
            for (const id of ["sliding-jamb-front", "sliding-jamb-rear", "sliding-sill"]) {
              const trim = archetypeExtent(posed, "x", [id]);
              near(drive === "left" ? trim.low : trim.high, drive === "left" ? leaf.high : leaf.low, id);
            }
            assert.ok(panel.low >= track.low - 1e-9 && panel.high <= track.high + 1e-9);
            for (const id of ["cargo-floor", "side-kerb-rear", `wheel-rear-${side}`, `hub-rear-${side}`]) {
              const body = archetypeExtent(posed, "x", [id]);
              const gap: number = drive === "left" ? body.low - leaf.high : leaf.low - body.high;
              assert.ok(gap >= 0.01 - 1e-9, id);
            }
          }
        }
  });

  test("closes a van's load bay behind a bulkhead, leaving the sliding door's opening in the kerb wall", (): void => {
    // Floor 0.42, roof 2.0, the bulkhead 2.6 m inside the rear doors' panel at 0.154.
    const van: Rear = rear();
    check(van, "bulkhead", [1.8, 1.58, 0.04], [0, 1.21, 0.174]);
    check(van, "cargo-floor", [1.76, 0.13, 2.64], [0.02, 0.485, -1.166]);
    check(van, "cargo-floor-kerb", [0.04, 0.13, 1.64], [-0.88, 0.485, -1.666]);
    check(van, "rear-door-left", [0.9, 1.45, 0.04], [0.45, 1.275, -2.466]);
    check(van, "rear-door-right", [0.9, 1.45, 0.04], [-0.45, 1.275, -2.466]);
    // The walls end at the rear doors' inner face, so a door swings clear of them.
    check(van, "side-driver", [0.04, 1.45, 2.6], [0.88, 1.275, -1.146]);
    check(van, "side-kerb-rear", [0.04, 1.45, 1.6], [-0.88, 1.275, -1.646]);
    const cargo: IAutoMovieAffordance = van.affordance("cargo");
    nearVector(cargo.frame.translation, 0, 0.55, -1.146);
    near(cargo.width, 1.72);
    near(cargo.depth, 2.6);
  });

  test("hinges each rear door at the outer jamb on its inner face", (): void => {
    const van: Rear = rear();
    for (const [side, sign] of [
      ["Left", 1],
      ["Right", -1],
    ] as const) {
      const hinge: IAutoMovieAffordance = van.affordance(`cargo${side}Door`);
      assert.equal(hinge.kind, "hinge");
      nearVector(hinge.frame.translation, sign * 0.9, 1.275, -2.446);
      assert.equal(hinge.travel, 180);
      const panel: string = `rear-door-${side.toLowerCase()}`;
      const rod: string = `rear-door-handle-${side.toLowerCase()}`;
      assert.deepEqual(hinge.parts, [panel, rod, `${rod}-right`, `${rod}-left`]);
      const bar = archetypeExtent(van, "x", [rod]);
      for (const mount of [`${rod}-right`, `${rod}-left`]) {
        near(archetypeExtent(van, "z", [mount]).high, archetypeExtent(van, "z", [panel]).low, "mount on door");
        const x = archetypeExtent(van, "x", [mount]);
        if (mount.endsWith("-right")) near(x.high, bar.low, "right mount on handle");
        else near(x.low, bar.high, "left mount on handle");
      }
      // The leaf runs from its hinge toward the middle along the frame's +X; a quarter turn about +Y points it back, out of the van.
      const along: IAutoMovieVector3 = AutoMovieArchetypeFrame.axis(hinge.frame, "x");
      const axis: IAutoMovieVector3 = AutoMovieArchetypeFrame.axis(hinge.frame, "y");
      nearVector(along, -sign, 0, 0);
      const turned: IAutoMovieVector3 = AutoMovieCoreVector3.cross(axis, along);
      nearVector(turned, 0, 0, -1);
      const handle: IAutoMovieAffordance = van.affordance(`cargo${side}DoorHandle`);
      assert.deepEqual([handle.kind, handle.grip, handle.rides], ["handle", "hook", `cargo${side}Door`]);
      nearVector(AutoMovieArchetypeFrame.axis(handle.frame, "y"), 0, 0, -1);
      near(handle.length, 0.12);
    }
  });
});

/** The van's rear at the reference body. */
function rear(): Rear {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension>({
    id: "car",
    name: "car",
    material: "steel",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCar.Dimension>("car", CAR_RECIPE_UNITS, undefined),
  });
  vanCarRear(builder, layoutCarBody("van", 1, VAN));
  return builder.build(1000);
}
