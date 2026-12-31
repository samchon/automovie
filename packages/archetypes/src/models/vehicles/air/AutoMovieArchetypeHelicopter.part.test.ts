import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import { assertPartPlay } from "../../../internal/test/archetypes/assertPartPlay";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { shiftPartPort } from "../../../internal/test/archetypes/shiftPartPort";
import { AutoMovieArchetypeHelicopter } from "./AutoMovieArchetypeHelicopter";

const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
const cosine = (degrees: number): number => Math.cos((degrees * Math.PI) / 180);

/**
 * The published R44 II: 11.66 m long, 1.28 m wide and 3.28 m high, with rotors of 10.06 m and
 * 1.47 m. The hub of the main rotor stands at 3.13 m, that of the tail rotor at `TAIL`.
 */
const TAIL: IPartFixture.Triple = [0.184, 0.42 * 3.28, 5.03 - 11.66 + 0.735];

const hovering = (
  read: (
    fixture: IPartFixture,
    shift: (
      port: string,
      state: Readonly<Record<string, number>>,
      expected: IPartFixture.Triple,
    ) => void,
  ) => void,
  part: IAutoMoviePartAssembly = AutoMovieArchetypeHelicopter.part(),
): void => {
  const fixture: IPartFixture = openPartFixture({ helicopter: part });
  try {
    read(fixture, (port, state, expected) =>
      assertTriple(
        shiftPartPort(fixture, "helicopter", port, state),
        expected,
        `${port} at ${JSON.stringify(state)}`,
      ),
    );
  } finally {
    fixture.close();
  }
};

test("stands a helicopter on its skids at its published size", (): void =>
  hovering((fixture) => {
    const { min, max } = fixture.extent("helicopter");
    assert.ok(Math.abs(min.y) <= 1e-9, `the skids stand at ${min.y}`);
    assert.ok(Math.abs(max.y - 3.28) <= 1e-6, `the hub tops at ${max.y}`);
    assert.ok(Math.abs(max.x - 5.03) <= 1e-6 && Math.abs(min.x + 5.03) <= 1e-6);
    // Halfway from the empty to the greatest mass.
    assert.ok(Math.abs(fixture.weigh("helicopter").mass - 908.5) <= 1e-6);
  }));

test("turns both rotors of a helicopter by one gearbox", (): void =>
  hovering((fixture) => {
    const at = (port: string, mainRotor: number): IPartFixture.Triple =>
      fixture.port("helicopter", port, { mainRotor }).at;
    assertTriple(at("mainBlade0Tip", 0), [5.03, 3.13, 0], "blade at rest");
    assertTriple(at("mainBlade1Tip", 0), [-5.03, 3.13, 0], "opposite blade");
    assertTriple(at("mainBlade0Tip", 90), [0, 3.13, -5.03], "blade after a quarter turn");
    assertTriple(at("tailBlade0Tip", 0), [TAIL[0], TAIL[1] + 0.735, TAIL[2]], "tail blade");
    // The tail rotor turns 5.95 times as far about the left side's outside.
    assertTriple(
      at("tailBlade0Tip", 10),
      [TAIL[0], TAIL[1] + 0.735 * cosine(59.5), TAIL[2] + 0.735 * sine(59.5)],
      "tail blade after ten degrees of the main rotor",
    );
  }));

test("pitches the blades of a helicopter from its levers and pedals", (): void =>
  hovering((_, shift) => {
    // Half a chord of 0.254 m ahead of its axis, the main blade's leading edge rises by 12.5 degrees.
    for (const blade of ["mainBlade0Edge", "mainBlade1Edge"])
      shift(blade, { rightCollective: 25 }, [
        0,
        0.127 * sine(12.5),
        (blade === "mainBlade0Edge" ? 1 : -1) * 0.127 * (1 - cosine(12.5)),
      ]);
    // Half a chord of 0.1 m ahead, the tail blade's goes 19 degrees out, or 16 degrees in.
    shift("tailBlade0Edge", { leftPedal: 0.07 }, [0.05 * sine(19), 0, 0.05 * (cosine(19) - 1)]);
    shift("tailBlade0Edge", { leftPedal: (-0.07 * 16) / 19 }, [
      -0.05 * sine(16),
      0,
      0.05 * (cosine(16) - 1),
    ]);
  }));

test("carries the hands and feet of a helicopter's front seats", (): void =>
  hovering((_, shift) => {
    // The grip's middle stands 0.385 m before the hinge of its lever.
    for (const side of ["left", "right"]) {
      shift(`${side}CollectiveGrip`, { rightCollective: 25 }, [
        0,
        0.385 * sine(25),
        0.385 * (cosine(25) - 1),
      ]);
      shift(`${side}SeatLeftPedal`, { leftPedal: 0.07 }, [0, 0, 0.07]);
      shift(`${side}SeatRightPedal`, { leftPedal: 0.07 }, [0, 0, -0.07]);
      // Each grip hangs 0.54 m over the foot of the stick.
      shift(`${side}CyclicGrip`, { cyclicPitch: 15 }, [
        0,
        0.54 * (cosine(15) - 1),
        0.54 * sine(15),
      ]);
    }
    // From the bar's middle the left grip stands 0.27 m out and 0.06 m under it.
    shift("leftCyclicGrip", { cyclicRoll: 12 }, [
      0.27 * (cosine(12) - 1) - 0.06 * sine(12),
      -0.27 * sine(12) - 0.06 * (cosine(12) - 1),
      0,
    ]);
  }));

test("swings each of a helicopter's four doors out by itself", (): void =>
  hovering((fixture, shift) => {
    // From the hinge a grip stands 0.015 m out and 0.655 m or 0.505 m behind.
    for (const [row, arm] of [
      ["Front", 0.655],
      ["Rear", 0.505],
    ] as const)
      for (const [side, sign] of [
        ["left", 1],
        ["right", -1],
      ] as const) {
        const state = { [`${side}${row}Door`]: 70 };
        shift(`${side}${row}DoorGrip`, state, [
          sign * (0.015 * cosine(70) + arm * sine(70) - 0.015),
          0,
          arm - arm * cosine(70) + 0.015 * sine(70),
        ]);
        shift(`${side === "left" ? "right" : "left"}${row}DoorGrip`, state, [0, 0, 0]);
        shift(`${side}${row}SillEdge`, state, [0, 0, 0]);
      }
    assertTriple(fixture.port("helicopter", "leftRearDoorGrip").out, [1, 0, 0], "out of the hull");
  }));

test("refuses a helicopter control beyond its stop or led by another", (): void =>
  hovering((fixture) => {
    for (const [control, value] of [
      ["rightCollective", 26],
      ["rightCollective", -1],
      ["cyclicRoll", 13],
      ["cyclicPitch", -16],
      ["leftPedal", -0.07],
      ["rightRearDoor", 71],
      ["tailRotor", 5],
      ["leftCollective", 5],
    ] as const)
      assert.throws(
        () => fixture.port("helicopter", "base", { [control]: value }),
        `${control} ${value}`,
      );
  }));

test("builds a helicopter to the rotor that its author states", (): void =>
  hovering(
    (fixture) => {
      const at = (port: string): IPartFixture.Triple => fixture.port("helicopter", port).at;
      // Four blades of 4 m stand a quarter turn apart.
      assertTriple(at("mainBlade0Tip"), [4, 3.13, 0], "first");
      assertTriple(at("mainBlade1Tip"), [0, 3.13, -4], "second");
      assertTriple(at("mainBlade2Tip"), [-4, 3.13, 0], "third");
      assertTriple(at("mainBlade3Tip"), [0, 3.13, 4], "fourth");
      assert.ok(Math.abs(fixture.weigh("helicopter").mass - 700) <= 1e-6);
    },
    AutoMovieArchetypeHelicopter.part({ rotor: 8, mass: 700, build: { mainRotor: { blades: 4, pitch: 12.5 } } }),
  ));

test("holds a shut helicopter door until its handle is pulled", () =>
  assertPartPlay.catchAtRest(AutoMovieArchetypeHelicopter.part(), "leftRearDoor", 40, "leftRearDoorRelease"));
