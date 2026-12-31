import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import type { IPartReading } from "../../../internal/test/archetypes/IPartReading";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { turnedAbout } from "../../../internal/test/archetypes/turnedAbout";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeMotorcycle } from "./AutoMovieArchetypeMotorcycle";

const PEG_SITES: readonly string[] = [
  "leftFlank",
  "leftFootrest",
  "leftGrip",
  "rightFlank",
  "rightFootrest",
  "rightGrip",
  "seat",
];
const BOARD_SITES: readonly string[] = [
  "floorboard",
  "leftFloorboard",
  "leftGrip",
  "rightFloorboard",
  "rightGrip",
  "seat",
];

/** Assert that the fork turns to either side about the published axis, which meets the ground ahead. */
function steers(
  machine: IPartReading,
  published: Readonly<{ rake: number; ahead: number; lock: number }>,
): void {
  const { rake, ahead, lock } = published;
  const lean: number = (rake * Math.PI) / 180;
  const ground: IPartFixture.Triple = [0, 0, ahead];
  const axis: IPartFixture.Triple = [0, Math.cos(lean), -Math.sin(lean)];
  for (const port of ["leftGrip", "rightGrip", "frontSpinMark"])
    for (const turn of [-lock, lock])
      machine.shifts(
        port,
        { steering: turn },
        turnedAbout(machine.port(port).at, ground, axis, turn),
      );
  // To the left with a positive turn.
  assert.ok(machine.port("frontSpinMark", { steering: lock }).at[0] > 0.1);
  machine.shifts("rearSpinMark", { steering: lock }, [0, 0, 0]);
  machine.shifts("seat", { steering: lock }, [0, 0, 0]);
  machine.refuses({ steering: lock + 1 }, { steering: -lock - 1 });
}

function weighs(machine: IPartReading, kg: number): void {
  assert.ok(Math.abs(machine.weigh().mass - kg) <= 1e-6);
}

test("stands a motorcycle on its published wheels with pegs for the feet", (): void =>
  readPart(AutoMovieArchetypeMotorcycle.part(), (hornet) => {
    assert.deepEqual(hornet.sites(), PEG_SITES);
    // Tyres of 120/70 and 160/60 on 17 in stand 1.41 m apart, under a bar of 0.8 m.
    const front: number = 0.2159 + 0.084;
    const rear: number = 0.2159 + 0.096;
    hornet.spans([-0.4, 0, -0.705 - rear], [0.4, 0.985 + 0.0111125, 0.705 + front]);
    hornet.stands("frontSpinMark", [0, front, 0.705 + front]);
    hornet.stands("rearSpinMark", [0, rear, rear - 0.705]);
    hornet.stands("seat", [0, 0.785, -0.07], [0, 1, 0]);
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      hornet.stands(`${side}Grip`, [0.34 * sign, 0.985, 0.405], [0, 1, 0]);
      hornet.stands(`${side}Footrest`, [0.25 * sign, 0.34, -0.195], [0, 1, 0]);
      hornet.stands(`${side}Flank`, [0.15 * sign, 0.755, -0.245], [sign, 0, 0]);
    }
    weighs(hornet, 191);
  }));

test("rolls and steers a motorcycle about its raked axis", (): void =>
  readPart(AutoMovieArchetypeMotorcycle.part(), (hornet) => {
    for (const [spin, radius] of [["frontSpin", 0.2999], ["rearSpin", 0.3119]] as const) {
      hornet.shifts(`${spin}Mark`, { [spin]: 90 }, [0, -radius, -radius]);
      hornet.shifts(`${spin}Mark`, { [spin]: 540 }, [0, 0, -2 * radius]);
    }
    steers(hornet, { rake: 25.5, ahead: 0.705 + 0.102, lock: 35 });
  }));

test("stands a scooter on its published wheels with a floor for the feet", (): void =>
  readPart(AutoMovieArchetypeMotorcycle.part({ kind: "scooter" }), (pcx) => {
    assert.deepEqual(pcx.sites(), BOARD_SITES);
    const front: number = 0.1778 + 0.077;
    const rear: number = 0.1651 + 0.091;
    pcx.stands("frontSpinMark", [0, front, 0.6575 + front]);
    pcx.stands("rearSpinMark", [0, rear, rear - 0.6575]);
    // The floor runs from the pedestal, 5 mm ahead of the middle, to a shield of 40 mm.
    const middle: number = 0.5 * (0.005 + 0.6575 - front - 0.02 - 0.04);
    pcx.stands("floorboard", [0, 0.275, middle], [0, 1, 0]);
    pcx.stands("leftFloorboard", [0.1, 0.275, middle], [0, 1, 0]);
    pcx.stands("rightFloorboard", [-0.1, 0.275, middle], [0, 1, 0]);
    pcx.stands("leftGrip", [0.31, 0.963, 0.3575], [0, 1, 0]);
    weighs(pcx, 134);
    steers(pcx, { rake: 26.5, ahead: 0.6575 + 0.08, lock: 35 });
  }));

test("makes a motorcycle of another model or of its author's own sizes", (): void => {
  // @ts-expect-error The scooter catalogue does not contain this motorcycle.
  refusePart(AutoMovieArchetypeMotorcycle.part({ kind: "scooter", model: "mt07" }), /model|mt07/);
  // @ts-expect-error A missing foot fitting must not select the pegs.
  refusePart(AutoMovieArchetypeMotorcycle.part({ kind: "motorcycle", feet: "stirrups" }), /feet|stirrups/);
  readPart(AutoMovieArchetypeMotorcycle.part({ kind: "motorcycle", model: "mt07" }), (mt07) => {
    mt07.stands("seat", [0, 0.805, -0.07], [0, 1, 0]);
    steers(mt07, { rake: 24 + 50 / 60, ahead: 0.7 + 0.09, lock: 35 });
    weighs(mt07, 182);
  });
  readPart(
    AutoMovieArchetypePart.use(
      AutoMovieArchetypeMotorcycle.part({
        kind: "motorcycle",
        seatHeight: { dimension: "seat" },
        rake: { dimension: "rake" },
        steeringLock: 40,
        mass: 150,
      }),
      {
        draw: {
          family: "motorcycle",
          units: { seat: "m", rake: "degrees" },
          fixed: { seat: 0.7, rake: 30 },
        },
      },
    ),
    (own) => {
      own.stands("leftGrip", [0.34, 0.9, 0.405], [0, 1, 0]);
      steers(own, { rake: 30, ahead: 0.807, lock: 40 });
      weighs(own, 150);
    },
  );
});

test("gives a scooter pegs and a motorcycle a floor", (): void => {
  readPart(AutoMovieArchetypeMotorcycle.part({ kind: "scooter", feet: "pegs" }), (scooter) => {
    assert.deepEqual(scooter.sites(), PEG_SITES);
    scooter.stands("leftFootrest", [0.25, 0.275, -0.195], [0, 1, 0]);
  });
  readPart(AutoMovieArchetypeMotorcycle.part({ kind: "motorcycle", feet: "board" }), (motorcycle) => {
    assert.deepEqual(motorcycle.sites(), BOARD_SITES);
    assert.ok(Math.abs(motorcycle.port("floorboard").at[1] - 0.34) <= 1e-9);
  });
});

test("refuses a motorcycle whose steering lock is a length", (): void =>
  refusePart(
    AutoMovieArchetypePart.use(AutoMovieArchetypeMotorcycle.part({ kind: "motorcycle", steeringLock: { dimension: "lock" } }), {
      draw: { family: "motorcycle", units: { lock: "m" }, fixed: { lock: 0.5 } },
    }),
    /unit|degree/i,
  ));

test("refuses a scooter whose pedestal leaves no floor for the feet", (): void =>
  refusePart(AutoMovieArchetypeMotorcycle.part({ kind: "scooter", pedestal: 0.7 }), /positive/));

test("mounts a steerable headlamp spot light and lamp lens outputs on a motorcycle", (): void => {
  const fixture: IPartFixture = openPartFixture({
    bike: AutoMovieArchetypeMotorcycle.part({ kind: "motorcycle" }),
    scooter: AutoMovieArchetypeMotorcycle.part({ kind: "scooter" }),
  });
  try {
    for (const id of ["bike", "scooter"] as const) {
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id },
          { type: "scene" },
        ),
      );
      assert.equal(scene.lights?.length, 1, `${id}: headlamp spot light`);
      assert.ok(
        scene.outputs?.some(({ to }) => to.type === "light" && to.property === "emission"),
        `${id}: headlamp light emission output`,
      );
      assert.ok(
        (scene.outputs?.filter(({ to }) => to.type === "material" && to.property === "emission")
          .length ?? 0) >= 6,
        `${id}: head, tail/brake and four indicator lens outputs`,
      );
    }
  } finally {
    fixture.close();
  }
});
