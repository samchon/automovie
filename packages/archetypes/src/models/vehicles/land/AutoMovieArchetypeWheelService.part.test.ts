import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeLugWrench as LugWrench } from "./AutoMovieArchetypeLugWrench";
import { AutoMovieArchetypeServiceJack as ServiceJack } from "./AutoMovieArchetypeServiceJack";
import { AutoMovieArchetypeServiceWheel as ServiceWheel } from "./AutoMovieArchetypeServiceWheel";
import { AutoMovieArchetypeWheelFastener as WheelFastener } from "./AutoMovieArchetypeWheelFastener";
import { AutoMovieArchetypeWheelHub as WheelHub } from "./AutoMovieArchetypeWheelHub";
import { AutoMovieArchetypeWheelService as WheelService } from "./AutoMovieArchetypeWheelService";

/** A hub with its wheel, its fastener and a wrench set on that, each joined by its ports. */
function changed(
  hub: WheelService.IPartParams = {},
  wheel: WheelService.IPartParams = hub,
): IAutoMoviePartAssembly {
  return A.assemble({
    base: "hub",
    uses: {
      hub: A.use(WheelService.partHub(hub)),
      wheel: A.use(WheelService.partWheel(wheel)),
      fastener: A.use(WheelService.partFastener(hub)),
      wrench: A.use(WheelService.partWrench(hub)),
    },
    joins: {
      seat: A.fixed(A.ref("hub", "mount"), A.ref("wheel", "mount")),
      thread: A.fixed(A.ref("hub", "fastenerMount"), A.ref("fastener", "mount")),
      socket: A.fixed(A.ref("fastener", "drive"), A.ref("wrench", "drive")),
    },
    ports: {
      base: A.ref("hub", "base"),
      fastenerMount: A.ref("hub", "fastenerMount"),
      fastenerSeat: A.ref("wheel", "fastenerSeat"),
      wheelGrip: A.ref("wheel", "leftGrip"),
      wrenchGrip: A.ref("wrench", "grip"),
    },
    controls: { spin: A.ref("hub", "spin"), turn: A.ref("fastener", "turn") },
  });
}

test("seats a wheel, its fastener and a wrench on one hub", (): void =>
  readPart(changed(), (chain) => {
    // The clamp meets the seat of the wheel where the pilot ends.
    chain.stands("fastenerMount", [0.025, 0.32, 0], [1, 0, 0]);
    chain.stands("fastenerSeat", [0.025, 0.32, 0], [1, 0, 0]);
    // The bar passes 45 mm outside a wheel 190 mm wide.
    chain.stands("wrenchGrip", [0.235, 0.505, 0], [1, 0, 0]);
    assert.ok(Math.abs(chain.weigh().mass - (12 + 18 + 0.25 + 1.5)) <= 1e-6);
  }));

test("turns a wrench with the fastener alone and all of them with the hub", (): void =>
  readPart(changed(), (chain) => {
    chain.shifts("wrenchGrip", { turn: 90 }, [0, -0.185, 0.185]);
    chain.shifts("wheelGrip", { turn: 90 }, [0, 0, 0]);
    chain.shifts("wrenchGrip", { spin: 90 }, [0, -0.185, 0.185]);
    chain.shifts("wheelGrip", { spin: 90 }, [0, -0.32, -0.32]);
  }));

test("refuses a bore that bites into the pilot or stands loose on it", (): void => {
  // The pilot has a radius of 18 mm and takes a gap of 0 to 5 mm.
  refusePart(changed({}, { boreRadius: 0.0175 }), /Radial clearance/);
  refusePart(changed({}, { boreRadius: 0.0235 }), /Radial clearance/);
  readPart(changed({}, { boreRadius: 0.0225 }), (chain) =>
    chain.stands("fastenerSeat", [0.025, 0.32, 0]),
  );
});

test("stands a service wheel on its tread with a grip at either side", (): void =>
  readPart(ServiceWheel.part(), (wheel) => {
    wheel.spans([0, 0, -0.32], [0.19, 0.64, 0.32]);
    wheel.stands("mount", [0, 0.32, 0], [1, 0, 0]);
    wheel.stands("leftGrip", [0.172, 0.32, 0.32], [0, 0, 1]);
    wheel.stands("rightGrip", [0.172, 0.32, -0.32], [0, 0, -1]);
    assert.deepEqual(wheel.sites(), ["leftGrip", "mount", "rightGrip"]);
    assert.ok(Math.abs(wheel.weigh().mass - 18) <= 1e-6);
  }));

test("spins the pilot of a hub on a carrier that stands still", (): void =>
  readPart(WheelHub.part(), (hub) => {
    assert.deepEqual(hub.sites(), ["fastenerMount", "liftMount", "mount"]);
    hub.stands("mount", [0, 0.32, 0], [1, 0, 0]);
    // Under a carrier 145 mm long behind a flange of 55 mm.
    hub.stands("liftMount", [-0.1275, 0.22, 0], [0, -1, 0]);
    hub.shifts("liftMount", { spin: 137 }, [0, 0, 0]);
    hub.shifts("mount", { spin: 137 }, [0, 0, 0]);
    assert.ok(Math.abs(hub.weigh().mass - 12) <= 1e-6);
  }));

test("winds a jack up to the carrier of the hub beside it", (): void =>
  readPart(ServiceJack.part(), (jack) => {
    assert.deepEqual(jack.sites(), ["grip", "mount"]);
    // As high as the underside of the carrier before it lifts.
    jack.stands("mount", [0, 0.22, 0], [0, 1, 0]);
    // One turn of the crank lifts the rack by 80 mm.
    for (const turn of [90, 180, 360])
      assert.ok(Math.abs(jack.follows("lift", "turn", turn) - (0.08 * turn) / 360) <= 1e-9);
    jack.shifts("mount", { turn: 360 }, [0, 0.08, 0]);
    jack.shifts("grip", { turn: 90 }, [-0.112, 0.112, 0]);
    jack.refuses({ turn: -1 }, { turn: 361 });
    assert.ok(Math.abs(jack.weigh().mass - 3) <= 1e-6);
  }));

test("winds a jack of half the pitch twice as far", (): void =>
  readPart(ServiceJack.part({ jackRise: 0.04 }), (jack) => {
    jack.shifts("mount", { turn: 720 }, [0, 0.08, 0]);
    jack.refuses({ turn: 721 });
  }));

test("turns the head of a fastener about its stem", (): void =>
  readPart(WheelFastener.part(), (fastener) => {
    assert.deepEqual(fastener.sites(), ["drive", "mount"]);
    fastener.stands("mount", [0, 0, 0], [1, 0, 0]);
    fastener.stands("drive", [0.034, 0, 0], [1, 0, 0]);
    fastener.shifts("drive", { turn: 725 }, [0, 0, 0]);
    assert.ok(Math.abs(fastener.weigh().mass - 0.25) <= 1e-6);
  }));

test("holds a wrench by its bar", (): void =>
  readPart(LugWrench.part(), (wrench) => {
    assert.deepEqual(wrench.sites(), ["drive", "grip"]);
    wrench.stands("drive", [0, 0, 0], [1, 0, 0]);
    wrench.stands("grip", [0.176, 0.185, 0], [1, 0, 0]);
    assert.ok(Math.abs(wrench.weigh().mass - 1.5) <= 1e-6);
  }));

test("declares one part from its own family and from the wheel service", (): void => {
  const stated = { radius: 0.3, width: 0.2, pilotLength: 0.03, mass: 7 } as const;
  assert.deepEqual(WheelService.partHub(stated), WheelHub.part(stated));
  assert.deepEqual(WheelService.partWheel(stated), ServiceWheel.part(stated));
  assert.deepEqual(WheelService.partFastener(stated), WheelFastener.part(stated));
  assert.deepEqual(WheelService.partWrench(stated), LugWrench.part(stated));
  assert.deepEqual(WheelService.partJack(stated), ServiceJack.part(stated));
});

test("refuses a fastener whose clamp has no thickness", (): void =>
  refusePart(WheelFastener.part({ clampThickness: 0 }), /heights must increase/));

test("refuses a jack whose saddle has no thickness", (): void =>
  refusePart(ServiceJack.part({ saddleThickness: 0 }), /positive/));
