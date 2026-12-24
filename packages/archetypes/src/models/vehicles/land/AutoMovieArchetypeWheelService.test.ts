import assert from "node:assert/strict";
import { vclose } from "@automovie/config";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeLugWrench } from "./AutoMovieArchetypeLugWrench";
import { AutoMovieArchetypeServiceJack } from "./AutoMovieArchetypeServiceJack";
import { AutoMovieArchetypeServiceWheel } from "./AutoMovieArchetypeServiceWheel";
import { AutoMovieArchetypeWheelFastener } from "./AutoMovieArchetypeWheelFastener";
import { AutoMovieArchetypeWheelHub } from "./AutoMovieArchetypeWheelHub";
import { AutoMovieArchetypeWheelService } from "./AutoMovieArchetypeWheelService";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

function build(input: IAutoMovieModelDeclaration) {
  const publication = requireArchetypeFixture(compiler.model.compile(input));
  const { model } = publication;
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
    tables: ["direction", "extent", "pose", "state"],
    sites: model.affordances.map(({ id }) => id),
  }));
  return { model, reader };
}

function axis(part: ReturnType<typeof build>, site: string, axis: "x" | "y" | "z") {
  return requireArchetypeFixture(part.reader.read({
    type: "direction", state: {}, from: { site, axis },
  })).unit;
}

/** Turn a joint of a component. */
function posed(part: ReturnType<typeof build>, state: Readonly<Record<string, readonly [number]>>) {
  return requireArchetypeFixture(part.reader.read({ type: "pose", state }));
}

describe("AutoMovieArchetypeWheelService", (): void => {
  test("weighs every component at the author's mass", (): void => {
    const location = { file: "src/models/vehicles/land/AutoMovieArchetypeWheelService.test.ts", line: 35, column: 5 };
    for (const [create, mass] of [
      [AutoMovieArchetypeWheelHub.create, 5],
      [AutoMovieArchetypeServiceWheel.create, 18],
      [AutoMovieArchetypeWheelFastener.create, 0.24],
      [AutoMovieArchetypeLugWrench.create, 1.1],
      [AutoMovieArchetypeServiceJack.create, 4.8],
    ] as const) {
      const { model } = build(create({ location, mass }));
      assert.ok(Math.abs(model.properties!.mass - mass) <= 1e-9, `${model.id} ${model.properties!.mass}`);
    }
  });

  test("declares each component by its own producer too", (): void => {
    const params = { location: { file: "src/models/vehicles/land/AutoMovieArchetypeWheelService.test.ts", line: 49, column: 5 }, mass: 3 };
    assert.deepEqual(AutoMovieArchetypeWheelHub.create(params), AutoMovieArchetypeWheelService.createHub(params));
    assert.deepEqual(AutoMovieArchetypeServiceWheel.create(params), AutoMovieArchetypeWheelService.createWheel(params));
    assert.deepEqual(AutoMovieArchetypeWheelFastener.create(params), AutoMovieArchetypeWheelService.createFastener(params));
    assert.deepEqual(AutoMovieArchetypeLugWrench.create(params), AutoMovieArchetypeWheelService.createWrench(params));
    assert.deepEqual(AutoMovieArchetypeServiceJack.create(params), AutoMovieArchetypeWheelService.createJack(params));
  });

  test("turns the hub's flange with its seat and leaves the carrier", (): void => {
    const hub = build(AutoMovieArchetypeWheelService.createHub({ location: { file: "src/models/vehicles/land/AutoMovieArchetypeWheelService.test.ts", line: 59, column: 23 }, mass: 5 }));
    const turned = posed(hub, { spin: [90] });
    // Its +X pointed up; a quarter turn forward points it ahead.
    const ahead = requireArchetypeFixture(hub.reader.read({ type: "direction", state: { spin: [90] }, from: { site: "mount", axis: "x" } })).unit;
    assert.ok(vclose(axis(hub, "mount", "x"), { x: 0, y: 1, z: 0 }, 1e-9));
    assert.ok(vclose(ahead, { x: 0, y: 0, z: 1 }, 1e-9));
    assert.ok(vclose(stationerySite(turned, "mount").frame.translation, stationerySite(hub.model, "mount").frame.translation, 1e-9));
    assert.deepEqual(stationerySite(turned, "liftPoint").frame, stationerySite(hub.model, "liftPoint").frame);
  });

  test("winds a jack of three turns to its whole lift", (): void => {
    const location = { file: "src/models/vehicles/land/AutoMovieArchetypeWheelService.test.ts", line: 70, column: 5 };
    const sizes = { jackRise: 0.03, jackLift: 0.09 };
    const jack = build(AutoMovieArchetypeWheelService.createJack({ location, mass: 4.8, sizes }));
    const low = stationerySite(jack.model, "saddle").frame.translation.y;
    for (const [turn, rise] of [[360, 0.03], [1080, 0.09]] as const) {
      const high = stationerySite(posed(jack, { turn: [turn] }), "saddle").frame.translation.y;
      assert.ok(Math.abs(high - low - rise) <= 1e-9, `${turn}: ${high - low}`);
    }
    requireDrawnFaults(jack.reader.read({ type: "pose", state: { turn: [1081] } }));
    requireDrawnFaults(compiler.model.compile(
      AutoMovieArchetypeWheelService.createJack({ location, mass: 4.8, sizes: { jackLift: 0.16 } }),
    ));
  });

  test("builds a hub with a seat, a pilot face and an underside lift point", (): void => {
    const hub = build(AutoMovieArchetypeWheelService.createHub({ location: { file: "src/models/vehicles/land/AutoMovieArchetypeWheelService.test.ts", line: 30, column: 23 },  mass: 5 }));
    assert.equal(hub.model.id, "wheelHub");
    const mount = stationerySite(hub.model, "mount");
    const pilot = stationerySite(hub.model, "fastenerMount");
    const lift = stationerySite(hub.model, "liftPoint");
    assert.ok(Math.abs(mount.frame.translation.x) <= 1e-9);
    assert.ok(Math.abs(mount.frame.translation.y - 0.32) <= 1e-9);
    assert.ok(pilot.frame.translation.x > mount.frame.translation.x);
    assert.ok(lift.frame.translation.y < mount.frame.translation.y);
    assert.ok(vclose(axis(hub, "mount", "y"), { x: 1, y: 0, z: 0 }, 1e-9));
    assert.ok(vclose(axis(hub, "fastenerMount", "y"), { x: 1, y: 0, z: 0 }, 1e-9));
    assert.ok(vclose(axis(hub, "liftPoint", "y"), { x: 0, y: -1, z: 0 }, 1e-9));
    // The pilot runs out of the flange's face on the axle to the fastener mount.
    const flange = archetypeExtent(hub.reader, "x", ["flange"]);
    const along = archetypeExtent(hub.reader, "x", ["pilot"]);
    const height = archetypeExtent(hub.reader, "y", ["pilot"]);
    assert.ok(Math.abs(along.low - flange.high) <= 1e-9, `${along.low} against ${flange.high}`);
    assert.ok(Math.abs((height.low + height.high) / 2 - mount.frame.translation.y) <= 1e-9);
    assert.ok(Math.abs(pilot.frame.translation.x - along.high) <= 1e-9);
    assert.ok(Math.abs(pilot.frame.translation.y - mount.frame.translation.y) <= 1e-9);
  });

  test("builds a wheel resting on the floor with mirrored outward grips and a hub seat", (): void => {
    const wheel = build(AutoMovieArchetypeWheelService.createWheel({ location: { file: "src/models/vehicles/land/AutoMovieArchetypeWheelService.test.ts", line: 53, column: 25 },  mass: 18 }));
    const hub = build(AutoMovieArchetypeWheelService.createHub({ location: { file: "src/models/vehicles/land/AutoMovieArchetypeWheelService.test.ts", line: 54, column: 23 },  mass: 5 }));
    assert.equal(wheel.model.id, "serviceWheel");
    const extent = archetypeExtent(wheel.reader, "y");
    assert.ok(Math.abs(extent.low) <= 1e-9, `floor ${extent.low}`);
    const mount = stationerySite(wheel.model, "mount");
    assert.ok(
      vclose(
        mount.frame.translation,
        stationerySite(hub.model, "mount").frame.translation,
        1e-9,
      ),
    );
    assert.ok(vclose(axis(wheel, "mount", "y"), { x: 1, y: 0, z: 0 }, 1e-9));
    const left = stationerySite(wheel.model, "gripLeft");
    const right = stationerySite(wheel.model, "gripRight");
    assert.ok(Math.abs(left.frame.translation.z + right.frame.translation.z) <= 1e-9);
    assert.ok(left.frame.translation.z > 0);
    assert.ok(vclose(axis(wheel, "gripLeft", "y"), { x: 0, y: 0, z: 1 }, 1e-9));
    assert.ok(vclose(axis(wheel, "gripRight", "y"), { x: 0, y: 0, z: -1 }, 1e-9));
  });

  test("turns a fastener's head and carried drive together about the axle", (): void => {
    const fastener = build(AutoMovieArchetypeWheelService.createFastener({ location: { file: "src/models/vehicles/land/AutoMovieArchetypeWheelService.test.ts", line: 76, column: 28 },  mass: 0.24 }));
    const mount = stationerySite(fastener.model, "mount");
    const drive = stationerySite(fastener.model, "drive");
    assert.ok(vclose(mount.frame.translation, { x: 0, y: 0, z: 0 }, 1e-9));
    assert.ok(drive.frame.translation.x > mount.frame.translation.x);
    assert.equal(fastener.reader.read({ type: "state", state: {} }).success, true);
    const turned = requireArchetypeFixture(fastener.reader.read({ type: "pose", state: { turn: [90] } }));
    const after = stationerySite(turned, "drive");
    assert.ok(after.frame.translation.x > 0);
    assert.ok(
      Math.abs(after.frame.rotation.x - drive.frame.rotation.x) +
        Math.abs(after.frame.rotation.y - drive.frame.rotation.y) +
        Math.abs(after.frame.rotation.z - drive.frame.rotation.z) +
        Math.abs(after.frame.rotation.w - drive.frame.rotation.w) >
        1e-6,
    );
    assert.deepEqual(stationerySite(turned, "mount").frame, mount.frame);
  });

  test("builds a socket wrench whose drive matches the fastener's face and grip the bar", (): void => {
    const wrench = build(AutoMovieArchetypeWheelService.createWrench({ location: { file: "src/models/vehicles/land/AutoMovieArchetypeWheelService.test.ts", line: 96, column: 26 },  mass: 1.1 }));
    assert.equal(wrench.model.id, "lugWrench");
    const drive = stationerySite(wrench.model, "drive");
    const grip = stationerySite(wrench.model, "grip");
    assert.ok(vclose(drive.frame.translation, { x: 0, y: 0, z: 0 }, 1e-9));
    assert.ok(vclose(axis(wrench, "drive", "y"), { x: 1, y: 0, z: 0 }, 1e-9));
    assert.ok(vclose(axis(wrench, "grip", "y"), { x: 1, y: 0, z: 0 }, 1e-9));
    assert.ok(vclose(axis(wrench, "grip", "x"), { x: 0, y: 1, z: 0 }, 1e-9));
    assert.ok(Math.abs(grip.aperture! - archetypeExtent(wrench.reader, "z", ["bar"]).size) <= 1e-9);
    // The bar rises from the extension's end, and the grip lies on the bar.
    const bar = archetypeExtent(wrench.reader, "x", ["bar"]);
    const across: number = (bar.low + bar.high) / 2;
    assert.ok(Math.abs(across - archetypeExtent(wrench.reader, "x", ["extension"]).high) <= 1e-9);
    assert.ok(Math.abs(grip.frame.translation.x - across) <= 1e-9);
    const rise = archetypeExtent(wrench.reader, "y", ["bar"]);
    assert.ok(grip.frame.translation.y > rise.low && grip.frame.translation.y < rise.high);
  });

  test("clamps the wheel under a flange wider than its bore", (): void => {
    const location = { file: "src/models/vehicles/land/AutoMovieArchetypeWheelService.test.ts", line: 113, column: 5 };
    const { boreRadius, seatRadius, seatThickness, clampRadius } = AutoMovieArchetypeWheelService.REFERENCE;
    const fastener = build(AutoMovieArchetypeWheelService.createFastener({ location, mass: 0.24 }));
    const hub = build(AutoMovieArchetypeWheelService.createHub({ location, mass: 5 }));
    const wheel = build(AutoMovieArchetypeWheelService.createWheel({ location, mass: 18 }));
    const clamp = archetypeExtent(fastener.reader, "y", ["clamp"]);
    assert.ok(Math.abs(clamp.size - 2 * clampRadius) <= 1e-6, `${clamp.size}`);
    assert.ok(clampRadius > boreRadius);
    // The flange's face, seated on the pilot, lies on the wheel's seat.
    const seat = archetypeExtent(wheel.reader, "x", ["seat"]);
    assert.ok(Math.abs(seat.high - seatThickness) <= 1e-9);
    assert.ok(stationerySite(hub.model, "fastenerMount").frame.translation.x <= seat.high + 1e-9);

    const faulty = (declaration: IAutoMovieModelDeclaration): void => {
      requireDrawnFaults(compiler.model.compile(declaration));
    };
    faulty(AutoMovieArchetypeWheelService.createFastener({ location, mass: 0.24, sizes: { clampRadius: boreRadius } }));
    faulty(AutoMovieArchetypeWheelService.createFastener({ location, mass: 0.24, sizes: { clampRadius: seatRadius + 0.001 } }));
    faulty(AutoMovieArchetypeWheelService.createHub({ location, mass: 5, sizes: { pilotRadius: boreRadius + 0.001 } }));
    faulty(AutoMovieArchetypeWheelService.createHub({ location, mass: 5, sizes: { pilotLength: seatThickness + 0.001 } }));
    faulty(AutoMovieArchetypeWheelService.createWheel({ location, mass: 18, sizes: { boreRadius: seatRadius } }));
    faulty(AutoMovieArchetypeWheelService.createWrench({ location, mass: 1.1, sizes: { socketOuterRadius: 0.024 } }));
    faulty(AutoMovieArchetypeWheelService.createJack({ location, mass: 4.8, sizes: { rackWidth: 0.05 } }));
  });

  test("builds every component to a smaller wheel's sizes", (): void => {
    const location = { file: "src/models/vehicles/land/AutoMovieArchetypeWheelService.test.ts", line: 140, column: 5 };
    const sizes = { radius: 0.28, width: 0.15, rimRadius: 0.17 };
    const wheel = build(AutoMovieArchetypeWheelService.createWheel({ location, mass: 14, sizes }));
    const hub = build(AutoMovieArchetypeWheelService.createHub({ location, mass: 5, sizes }));
    const wrench = build(AutoMovieArchetypeWheelService.createWrench({ location, mass: 1.1, sizes }));
    const jack = build(AutoMovieArchetypeWheelService.createJack({ location, mass: 4.8, sizes }));
    assert.ok(Math.abs(archetypeExtent(wheel.reader, "y").size - 2 * sizes.radius) <= 1e-6);
    assert.ok(Math.abs(stationerySite(hub.model, "mount").frame.translation.y - sizes.radius) <= 1e-9);
    assert.ok(stationerySite(wrench.model, "grip").frame.translation.x > 0);
    assert.ok(
      Math.abs(
        stationerySite(jack.model, "saddle").frame.translation.y -
          stationerySite(hub.model, "liftPoint").frame.translation.y,
      ) <= 1e-9,
    );
  });

  test("lifts a jack saddle from the hub underside through one crank turn", (): void => {
    const jack = build(AutoMovieArchetypeWheelService.createJack({ location: { file: "src/models/vehicles/land/AutoMovieArchetypeWheelService.test.ts", line: 115, column: 24 },  mass: 4.8 }));
    const hub = build(AutoMovieArchetypeWheelService.createHub({ location: { file: "src/models/vehicles/land/AutoMovieArchetypeWheelService.test.ts", line: 116, column: 23 },  mass: 5 }));
    const saddle = stationerySite(jack.model, "saddle");
    const lift = stationerySite(hub.model, "liftPoint");
    assert.ok(
      Math.abs(saddle.frame.translation.y - lift.frame.translation.y) <= 1e-9,
      `${saddle.frame.translation.y} against ${lift.frame.translation.y}`,
    );
    const raised = posed(jack, { turn: [360] });
    assert.ok(
      Math.abs(
        stationerySite(raised, "saddle").frame.translation.y -
          saddle.frame.translation.y -
          AutoMovieArchetypeWheelService.REFERENCE.jackRise,
      ) <= 1e-9,
    );
    requireDrawnFaults(jack.reader.read({ type: "pose", state: { turn: [361] } }));
  });
});
