import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeCar } from "./AutoMovieArchetypeCar";

const cockpit = { transmission: "manual", start: "key", parkingBrake: "lever" } as const;

test("car pedals keep their foot order on either side and move independently", () => {
  for (const drive of ["left", "right"] as const) {
    const x = drive === "left" ? 0.38 : -0.38;
    const params = {
      drive, cockpit, occupantOffset: 0.38, footOffset: 0.1, pedalTravel: 0.06, pedalPlane: 60,
    };
    readPart(AutoMovieArchetypeCar.part(params), (car) => {
      const pedals = ["accelerator", "brakePedal", "clutchPedal"];
      for (const [index, pedal] of pedals.entries()) {
        const face = pedal + "Face";
        assertNear(car.port(face).at[0], x + (index - 1) * 0.1, face);
        assertTriple(car.port(face).out, [0, 0.5, -Math.sqrt(3) / 2], face);
        for (const travel of [0.03, 0.06])
          car.shifts(face, { [pedal]: travel }, [0, -travel / 2, travel * Math.sqrt(3) / 2]);
        for (const other of pedals)
          if (other !== pedal) car.shifts(other + "Face", { [pedal]: 0.06 }, [0, 0, 0]);
        car.refuses({ [pedal]: -0.001 }, { [pedal]: 0.061 });
      }
    });
    readPart(AutoMovieArchetypeCar.part({ ...params, cockpit: { ...cockpit, transmission: "automatic" } }), (car) => {
      assert.deepEqual(car.sites().filter((id) => /PedalFace$/.test(id)), ["brakePedalFace"]);
      assertNear(car.port("brakePedalFace").at[0], x, "automatic brake");
      car.omits("clutchPedal");
    });
  }
});

test("car belt guides face inwards and each button presses flush with its own buckle", () => {
  const belt = {
    ...AutoMovieArchetypeCar.BUILD.belt, guideHeight: 0.84, rest: 0.23,
    button: { ...AutoMovieArchetypeCar.BUILD.belt.button, press: 0.004 },
    rear: { ...AutoMovieArchetypeCar.BUILD.belt.rear, apart: 0.17 },
  };
  readPart(AutoMovieArchetypeCar.part({
    cockpit, drive: "right", floorHeight: 0.3, width: 1.9,
    build: { belt, pillar: { ...AutoMovieArchetypeCar.BUILD.pillar, inset: 0.085 } },
  }), (car) => {
    for (const [seat, side] of [
      ["driver", -1], ["passenger", 1], ["rearLeft", 1], ["rearRight", -1],
    ] as const) {
      const name = seat + "Seatbelt";
      const guide = car.port(name + "Anchor");
      assertTriple(guide.out, [-side, 0, 0], name);
      assertNear(guide.at[0], side * 0.82, name);
      assertNear(guide.at[1], 1.14, name);
      assertTriple(car.port(name + "Tongue").at, [side * 0.83, 0.91, guide.at[2]], name);
      assertNear(car.port(name + "LowerAnchor").at[1], 0.35, name);
      const buckle = car.port(name + "Buckle");
      if (seat.startsWith("rear")) assertNear(buckle.at[0], side * 0.17, name);
      const release = name + "Release";
      for (const press of [0, 0.002, 0.004]) {
        const [x, y, z] = buckle.at;
        const state = { [release]: press };
        assertTriple(car.port(release, state).at, [x + 0.011, y + 0.004 - press, z], release);
        assert.deepEqual(car.port(name + "Buckle", state), buckle);
      }
      car.refuses({ [release]: -0.001 }, { [release]: 0.005 });
    }
  });
  for (const [part, seats] of [
    [AutoMovieArchetypeCar.part({ kind: "van", cockpit }), ["driver", "passenger"]],
    [AutoMovieArchetypeCar.part(), []],
  ] as const)
    readPart(part, (car) => {
      const ends = ["Anchor", "LowerAnchor", "Tongue", "Buckle", "Release"];
      assert.deepEqual(car.sites().filter((id) => id.includes("Seatbelt")),
        seats.flatMap((seat) => ends.map((end) => seat + "Seatbelt" + end)).sort());
      car.omits("rearLeftSeatbeltRelease", "rearRightSeatbeltRelease");
    });
});

test("car signal grip drops for a positive throw and the key stops at its own angle", () => {
  const build = {
    stalk: { ...AutoMovieArchetypeCar.BUILD.stalk, tip: 0.18, grip: 0.06, swing: 30 },
    ignition: { ...AutoMovieArchetypeCar.BUILD.ignition, turn: 65 },
  };
  readPart(AutoMovieArchetypeCar.part({ cockpit, build }), (car) => {
    car.port("base", { ignition: 65 });
    car.refuses({ ignition: -1 }, { ignition: 66 }, { turnSignalStalk: -31 }, { turnSignalStalk: 31 });
    for (const angle of [-30, -15, 15, 30]) {
      const radians = angle * Math.PI / 180;
      car.shifts("turnSignalGrip", { turnSignalStalk: angle },
        [0.15 * (Math.cos(radians) - 1), -0.15 * Math.sin(radians), 0]);
    }
  });
});

test("car side mirrors ride the opening doors while the rearview glass stays fixed", () => {
  const build = {
    doorMirror: { ...AutoMovieArchetypeCar.BUILD.doorMirror, outside: 0.18 },
    mirror: { ...AutoMovieArchetypeCar.BUILD.mirror, below: 0.16 },
  };
  readPart(AutoMovieArchetypeCar.part({ cockpit, width: 1.8, height: 1.5, drive: "right", build }), (car) => {
    const rear = car.port("rearviewMirror");
    assertTriple(rear.out, [0, 0, -1], "rear glass");
    assertNear(rear.at[1], 1.3025, "glass centred under the housing's top edge");
    for (const [name, sign] of [["driver", -1], ["passenger", 1]] as const) {
      const glass = name + "SideMirror";
      assertNear(car.port(glass).at[0], sign * 1.08, glass);
      for (const angle of [0, 30, 60]) {
        const state = { [name + "DoorRelease"]: 1, [name + "Door"]: angle };
        const radians = angle * Math.PI / 180;
        assertTriple(car.port(glass, state).out, [sign * Math.sin(radians), 0, -Math.cos(radians)], glass);
        assert.deepEqual(car.port("rearviewMirror", state), rear);
      }
    }
  });
  readPart(AutoMovieArchetypeCar.part({ build }), (car) => assert.deepEqual(car.sites().filter((id) => id.endsWith("Mirror")), []));
});

test("car engine occupies the stated share of the clear bay and leaves both end gaps", () => {
  const params = {
    width: 1.9, frontWheelhouse: 0.45, beltHeight: 1, bonnetDrop: 0.1, floorHeight: 0.3,
    build: { engine: { width: 0.6, height: 0.75, gap: 0.08 } },
  };
  const fixture = openPartFixture({ motor: AutoMovieArchetypeCar.part(params), empty: AutoMovieArchetypeCar.part({ ...params, engine: false }) });
  try {
    const bounds = (id: string, name: string) => {
      const scene = requireArchetypeFixture(fixture.compiler.parts.appearance(id));
      return AutoMovieGeometryModel.restExtent(scene.parts.filter((p) => p.id.endsWith("body-" + name)));
    };
    const { min, max } = bounds("motor", "engine");
    assertTriple([min.x, min.y, max.x], [-0.3, 0.3, 0.3], "one metre between wheelhouses");
    assertNear(max.y, 0.75, "three quarters of the 600 mm rise");
    const bumper = bounds("motor", "bumper");
    const firewall = bounds("motor", "firewall");
    assertNear(bumper.min.z - max.z, 0.08, "bumper gap");
    assertNear(min.z - firewall.max.z, 0.08, "firewall gap");
    assert.deepEqual(bounds("empty", "bumper"), bumper);
    assert.deepEqual(bounds("empty", "firewall"), firewall);
    assert.deepEqual(fixture.port("empty", "bonnetGrip"), fixture.port("motor", "bonnetGrip"));
  } finally {
    fixture.close();
  }
});
