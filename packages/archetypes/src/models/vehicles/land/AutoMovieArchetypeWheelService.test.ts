import assert from "node:assert/strict";
import { vclose } from "@automovie/config";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeWheelService } from "./AutoMovieArchetypeWheelService";

function axis(
  frame: Parameters<typeof AutoMovieArchetypeFrame.axis>[0],
  name: "x" | "y" | "z",
): { x: number; y: number; z: number } {
  return AutoMovieArchetypeFrame.axis(frame, name);
}

describe("AutoMovieArchetypeWheelService", (): void => {
  test("builds a hub with a seat, a pilot face and an underside lift point", (): void => {
    const hub = AutoMovieArchetypeWheelService.createHub();
    assert.equal(hub.id, "wheelHub");
    const mount = hub.affordance("mount");
    const pilot = hub.affordance("fastenerMount");
    const lift = hub.affordance("liftPoint");
    assert.ok(Math.abs(mount.frame.translation.x) <= 1e-9);
    assert.ok(Math.abs(mount.frame.translation.y - 0.32) <= 1e-9);
    assert.ok(pilot.frame.translation.x > mount.frame.translation.x);
    assert.ok(lift.frame.translation.y < mount.frame.translation.y);
    assert.ok(vclose(axis(mount.frame, "y"), { x: 1, y: 0, z: 0 }, 1e-9));
    assert.ok(vclose(axis(pilot.frame, "y"), { x: 1, y: 0, z: 0 }, 1e-9));
    assert.ok(vclose(axis(lift.frame, "y"), { x: 0, y: -1, z: 0 }, 1e-9));
    // The pilot runs out of the flange's face on the axle to the fastener mount.
    const flange = archetypeExtent(hub, "x", ["flange"]);
    const along = archetypeExtent(hub, "x", ["pilot"]);
    const height = archetypeExtent(hub, "y", ["pilot"]);
    assert.ok(Math.abs(along.low - flange.high) <= 1e-9, `${along.low} against ${flange.high}`);
    assert.ok(Math.abs((height.low + height.high) / 2 - mount.frame.translation.y) <= 1e-9);
    assert.ok(Math.abs(pilot.frame.translation.x - along.high) <= 1e-9);
    assert.ok(Math.abs(pilot.frame.translation.y - mount.frame.translation.y) <= 1e-9);
  });

  test("builds a wheel resting on the floor with mirrored outward grips and a hub seat", (): void => {
    const wheel = AutoMovieArchetypeWheelService.createWheel();
    const hub = AutoMovieArchetypeWheelService.createHub();
    assert.equal(wheel.id, "serviceWheel");
    const extent = archetypeExtent(wheel, "y");
    assert.ok(Math.abs(extent.low) <= 1e-9, `floor ${extent.low}`);
    const mount = wheel.affordance("mount");
    assert.ok(
      vclose(
        mount.frame.translation,
        hub.affordance("mount").frame.translation,
        1e-9,
      ),
    );
    assert.ok(vclose(axis(mount.frame, "y"), { x: 1, y: 0, z: 0 }, 1e-9));
    const left = wheel.affordance("gripLeft");
    const right = wheel.affordance("gripRight");
    assert.ok(Math.abs(left.frame.translation.z + right.frame.translation.z) <= 1e-9);
    assert.ok(left.frame.translation.z > 0);
    assert.ok(vclose(axis(left.frame, "y"), { x: 0, y: 0, z: 1 }, 1e-9));
    assert.ok(vclose(axis(right.frame, "y"), { x: 0, y: 0, z: -1 }, 1e-9));
  });

  test("turns a fastener's head and carried drive together about the axle", (): void => {
    const fastener = AutoMovieArchetypeWheelService.createFastener();
    const mount = fastener.affordance("mount");
    const drive = fastener.affordance("drive");
    assert.ok(vclose(mount.frame.translation, { x: 0, y: 0, z: 0 }, 1e-9));
    assert.ok(drive.frame.translation.x > mount.frame.translation.x);
    assert.equal(fastener.travel("turn").success, true);
    const turned = requireArchetypeFixture(fastener.articulate({ turn: 90 }));
    const after = turned.affordance("drive");
    assert.ok(after.frame.translation.x > 0);
    assert.ok(
      Math.abs(after.frame.rotation.x - drive.frame.rotation.x) +
        Math.abs(after.frame.rotation.y - drive.frame.rotation.y) +
        Math.abs(after.frame.rotation.z - drive.frame.rotation.z) +
        Math.abs(after.frame.rotation.w - drive.frame.rotation.w) >
        1e-6,
    );
    assert.deepEqual(turned.affordance("mount").frame, mount.frame);
  });

  test("builds a socket wrench whose drive matches the fastener's face and grip the bar", (): void => {
    const wrench = AutoMovieArchetypeWheelService.createWrench();
    assert.equal(wrench.id, "lugWrench");
    const drive = wrench.affordance("drive");
    const grip = wrench.affordance("grip");
    assert.ok(vclose(drive.frame.translation, { x: 0, y: 0, z: 0 }, 1e-9));
    assert.ok(vclose(axis(drive.frame, "y"), { x: 1, y: 0, z: 0 }, 1e-9));
    assert.ok(vclose(axis(grip.frame, "y"), { x: 1, y: 0, z: 0 }, 1e-9));
    assert.ok(vclose(axis(grip.frame, "x"), { x: 0, y: 1, z: 0 }, 1e-9));
    assert.ok(Math.abs(grip.aperture! - archetypeExtent(wrench, "z", ["bar"]).size) <= 1e-9);
    // The bar rises from the extension's end, and the grip lies on the bar.
    const bar = archetypeExtent(wrench, "x", ["bar"]);
    const across: number = (bar.low + bar.high) / 2;
    assert.ok(Math.abs(across - archetypeExtent(wrench, "x", ["extension"]).high) <= 1e-9);
    assert.ok(Math.abs(grip.frame.translation.x - across) <= 1e-9);
    const rise = archetypeExtent(wrench, "y", ["bar"]);
    assert.ok(grip.frame.translation.y > rise.low && grip.frame.translation.y < rise.high);
  });

  test("lifts a jack saddle from the hub underside through one crank turn", (): void => {
    const jack = AutoMovieArchetypeWheelService.createJack();
    const hub = AutoMovieArchetypeWheelService.createHub();
    const saddle = jack.affordance("saddle");
    const lift = hub.affordance("liftPoint");
    assert.ok(
      Math.abs(saddle.frame.translation.y - lift.frame.translation.y) <= 1e-9,
      `${saddle.frame.translation.y} against ${lift.frame.translation.y}`,
    );
    const raised = requireArchetypeFixture(jack.articulate({ turn: 360 }));
    assert.ok(
      Math.abs(
        raised.affordance("saddle").frame.translation.y -
          saddle.frame.translation.y -
          0.08,
      ) <= 1e-9,
    );
    assert.ok(!jack.articulate({ turn: 361 }).success);
  });
});
