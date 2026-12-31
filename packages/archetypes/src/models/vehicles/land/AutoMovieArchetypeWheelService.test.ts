import { WHEEL_SERVICE_SIZE } from "../../../internal/wheel-service/WHEEL_SERVICE_SIZE";
import assert from "node:assert/strict";
import { vclose } from "@automovie/config";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeLugWrench } from "./AutoMovieArchetypeLugWrench";
import { AutoMovieArchetypeServiceJack } from "./AutoMovieArchetypeServiceJack";
import { AutoMovieArchetypeServiceWheel } from "./AutoMovieArchetypeServiceWheel";
import { AutoMovieArchetypeWheelFastener } from "./AutoMovieArchetypeWheelFastener";
import { AutoMovieArchetypeWheelHub } from "./AutoMovieArchetypeWheelHub";
import { AutoMovieArchetypeWheelService } from "./AutoMovieArchetypeWheelService";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";

function build(input: IAutoMovieModelDeclaration) {
  const publication = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(input));
  const { model } = publication;
  const reader = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(publication, {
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
  for (const [component, create, named, slots, mass] of [
    ["hub", AutoMovieArchetypeWheelService.createHub, AutoMovieArchetypeWheelHub.create, ["carrier", "flange", "pilot"], 5],
    ["wheel", AutoMovieArchetypeWheelService.createWheel, AutoMovieArchetypeServiceWheel.create, ["tyre", "rim"], 18],
    ["fastener", AutoMovieArchetypeWheelService.createFastener, AutoMovieArchetypeWheelFastener.create, ["stem", "clamp", "hex"], 0.24],
    ["wrench", AutoMovieArchetypeWheelService.createWrench, AutoMovieArchetypeLugWrench.create, ["socket", "extension", "bar"], 1.1],
    ["jack", AutoMovieArchetypeWheelService.createJack, AutoMovieArchetypeServiceJack.create, ["jackHousing", "jackSteel", "crankGrip"], 4.8],
  ] as const)
    test(`the named ${component} passes each selected finish through to the visible parts`, () => {
      const selected = ["#452124", "#345160", "#712542"].slice(0, slots.length);
      const colors = Object.fromEntries(slots.map((key, index) => [key, selected[index]!]));
      const params = { mass, colors };
      const declaration = named(params);
      assert.deepEqual(declaration, create(params));
      const { model } = build(declaration);
      const palette = new Map(model.materials.map((m) => [m.id, m.baseColor.hex]));
      assert.deepEqual(new Set(model.parts.map((part) => part.material && palette.get(part.material))), new Set(selected));
    });

  test("weighs every component at the author's mass", (): void => {
    for (const [create, mass] of [
      [AutoMovieArchetypeWheelHub.create, 5],
      [AutoMovieArchetypeServiceWheel.create, 18],
      [AutoMovieArchetypeWheelFastener.create, 0.24],
      [AutoMovieArchetypeLugWrench.create, 1.1],
      [AutoMovieArchetypeServiceJack.create, 4.8],
    ] as const) {
      const { model } = build(create({ mass }));
      assert.ok(Math.abs(model.properties!.mass - mass) <= 1e-9, `${model.id} ${model.properties!.mass}`);
    }
  });

  test("turns the hub's flange with its seat and leaves the carrier", (): void => {
    const hub = build(AutoMovieArchetypeWheelService.createHub({ mass: 5 }));
    const turned = posed(hub, { spin: [90] });
    // Its +X pointed up; a quarter turn forward points it ahead.
    const ahead = requireArchetypeFixture(hub.reader.read({ type: "direction", state: { spin: [90] }, from: { site: "mount", axis: "x" } })).unit;
    assert.ok(vclose(axis(hub, "mount", "x"), { x: 0, y: 1, z: 0 }, 1e-9));
    assert.ok(vclose(ahead, { x: 0, y: 0, z: 1 }, 1e-9));
    assert.ok(vclose(stationerySite(turned, "mount").frame.translation, stationerySite(hub.model, "mount").frame.translation, 1e-9));
    assert.deepEqual(stationerySite(turned, "liftMount").frame, stationerySite(hub.model, "liftMount").frame);
  });

  test("winds a jack of three turns to its whole lift", (): void => {
    const sizes = { jackRise: 0.03, jackLift: 0.09 };
    const jack = build(AutoMovieArchetypeWheelService.createJack({ mass: 4.8, sizes }));
    const low = stationerySite(jack.model, "mount").frame.translation.y;
    for (const [turn, rise] of [[360, 0.03], [1080, 0.09]] as const) {
      const high = stationerySite(posed(jack, { turn: [turn] }), "mount").frame.translation.y;
      assert.ok(Math.abs(high - low - rise) <= 1e-9, `${turn}: ${high - low}`);
    }
    assertArchetypeFault(
      AutoMovieArchetypeWheelService.createJack({ mass: 4.8, sizes: { jackLift: 0.16 } }),
      "The raised rack's foot stays in its guide.",
    );
  });

  test("builds a hub with a seat, a pilot face and an underside lift point", (): void => {
    const hub = build(AutoMovieArchetypeWheelService.createHub({ mass: 5 }));
    assert.equal(hub.model.id, "wheelHub");
    const mount = stationerySite(hub.model, "mount");
    const pilot = stationerySite(hub.model, "fastenerMount");
    const lift = stationerySite(hub.model, "liftMount");
    assert.ok(Math.abs(mount.frame.translation.x) <= 1e-9);
    assert.ok(Math.abs(mount.frame.translation.y - WHEEL_SERVICE_SIZE.radius) <= 1e-9);
    assert.ok(pilot.frame.translation.x > mount.frame.translation.x);
    assert.ok(lift.frame.translation.y < mount.frame.translation.y);
    assert.ok(vclose(axis(hub, "mount", "y"), { x: 1, y: 0, z: 0 }, 1e-9));
    assert.ok(vclose(axis(hub, "fastenerMount", "y"), { x: 1, y: 0, z: 0 }, 1e-9));
    assert.ok(vclose(axis(hub, "liftMount", "y"), { x: 0, y: -1, z: 0 }, 1e-9));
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
    const wheel = build(AutoMovieArchetypeWheelService.createWheel({ mass: 18 }));
    const hub = build(AutoMovieArchetypeWheelService.createHub({ mass: 5 }));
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
    const left = stationerySite(wheel.model, "leftGrip");
    const right = stationerySite(wheel.model, "rightGrip");
    assert.ok(Math.abs(left.frame.translation.z + right.frame.translation.z) <= 1e-9);
    assert.ok(left.frame.translation.z > 0);
    assert.ok(vclose(axis(wheel, "leftGrip", "y"), { x: 0, y: 0, z: 1 }, 1e-9));
    assert.ok(vclose(axis(wheel, "rightGrip", "y"), { x: 0, y: 0, z: -1 }, 1e-9));
  });

  test("turns a fastener's head and carried drive together about the axle", (): void => {
    const fastener = build(AutoMovieArchetypeWheelService.createFastener({ mass: 0.24 }));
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
    const wrench = build(AutoMovieArchetypeWheelService.createWrench({ mass: 1.1 }));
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
    const { boreRadius, seatThickness, clampRadius } = AutoMovieArchetypeWheelService.REFERENCE;
    const fastener = build(AutoMovieArchetypeWheelService.createFastener({ mass: 0.24 }));
    const hub = build(AutoMovieArchetypeWheelService.createHub({ mass: 5 }));
    const wheel = build(AutoMovieArchetypeWheelService.createWheel({ mass: 18 }));
    const clamp = archetypeExtent(fastener.reader, "y", ["clamp"]);
    assert.ok(Math.abs(clamp.size - 2 * clampRadius) <= 1e-6, `${clamp.size}`);
    assert.ok(clampRadius > boreRadius);
    // The flange's face, seated on the pilot, lies on the wheel's seat.
    const seat = archetypeExtent(wheel.reader, "x", ["seat"]);
    assert.ok(Math.abs(seat.high - seatThickness) <= 1e-9);
    assert.ok(stationerySite(hub.model, "fastenerMount").frame.translation.x <= seat.high + 1e-9);

  });

  test("names the sizes that keep the components from fitting each other", (): void => {
    const { boreRadius, seatRadius, seatThickness } = AutoMovieArchetypeWheelService.REFERENCE;
    const { createFastener, createHub, createJack, createWheel, createWrench } = AutoMovieArchetypeWheelService;
    for (const [declaration, reason] of [
      [createFastener({ mass: 0.24, sizes: { clampRadius: boreRadius } }), "The clamping flange bears on the wheel round its bore."],
      [createFastener({ mass: 0.24, sizes: { clampRadius: seatRadius + 0.001 } }), "The clamping flange lies on the wheel's flat seat."],
      [createHub({ mass: 5, sizes: { pilotRadius: boreRadius + 0.001 } }), "The wheel's bore slides over the pilot."],
      [createHub({ mass: 5, sizes: { pilotLength: seatThickness + 0.001 } }), "The pilot ends within the wheel's seat"],
      [createWheel({ mass: 18, sizes: { boreRadius: seatRadius } }), "The seat lies round the bore."],
      [createWrench({ mass: 1.1, sizes: { socketOuterRadius: 0.024 } }), "The socket has a wall round its recess."],
      [createJack({ mass: 4.8, sizes: { rackWidth: 0.05 } }), "rack"],
    ] satisfies [IAutoMovieModelDeclaration, string][])
      assertArchetypeFault(declaration, reason);
  });

  test("builds every component to a smaller wheel's sizes", (): void => {
    const sizes = { radius: 0.28, width: 0.15, rimRadius: 0.17 };
    const wheel = build(AutoMovieArchetypeWheelService.createWheel({ mass: 14, sizes }));
    const hub = build(AutoMovieArchetypeWheelService.createHub({ mass: 5, sizes }));
    const wrench = build(AutoMovieArchetypeWheelService.createWrench({ mass: 1.1, sizes }));
    const jack = build(AutoMovieArchetypeWheelService.createJack({ mass: 4.8, sizes }));
    assert.ok(Math.abs(archetypeExtent(wheel.reader, "y").size - 2 * sizes.radius) <= 1e-6);
    assert.ok(Math.abs(stationerySite(hub.model, "mount").frame.translation.y - sizes.radius) <= 1e-9);
    assert.ok(stationerySite(wrench.model, "grip").frame.translation.x > 0);
    assert.ok(
      Math.abs(
        stationerySite(jack.model, "mount").frame.translation.y -
          stationerySite(hub.model, "liftMount").frame.translation.y,
      ) <= 1e-9,
    );
  });

  test("stands a jack's saddle under the hub's lift point", (): void => {
    const jack = build(AutoMovieArchetypeWheelService.createJack({ mass: 4.8 }));
    const hub = build(AutoMovieArchetypeWheelService.createHub({ mass: 5 }));
    const saddle = stationerySite(jack.model, "mount");
    const lift = stationerySite(hub.model, "liftMount");
    assert.ok(
      Math.abs(saddle.frame.translation.y - lift.frame.translation.y) <= 1e-9,
      `${saddle.frame.translation.y} against ${lift.frame.translation.y}`,
    );
  });
});
