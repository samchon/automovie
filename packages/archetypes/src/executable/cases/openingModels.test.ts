import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";
import { AutoMovieArchetypeHatch } from "../../models/architecture/building/AutoMovieArchetypeHatch";
import { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { readArchetypeDirection } from "./internal/readArchetypeDirection";
import { spanArchetypeParts } from "./internal/spanArchetypeParts";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";

const IN: number = AutoMovieArchetypeUnits.INCH;
const MM: number = 1e-3;

function span(
  model: AutoMovieArchetype,
  along: "x" | "y" | "z",
  parts: string[] | null = null,
): readonly [number, number] {
  return spanArchetypeParts(model, parts, readArchetypeDirection(model, along));
}

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= MM, `${label}: ${got}, ${wanted}`);
}

describe("a door", (): void => {
  test("slides on a slider or swings on a hinge, its clear opening off-centre by half the leaf", (): void => {
    const sliding = requireArchetypeFixture(
      AutoMovieArchetypeDoor.create(
        { kind: "sliding", latchBackset: "2-3/4in" },
        31,
      ),
    );
    assert.equal(sliding.affordance("slide").kind, "slider");
    for (const [hinge, sign] of [
      ["right", -1],
      ["left", 1],
    ] as const) {
      const door = requireArchetypeFixture(
        AutoMovieArchetypeDoor.create({
          kind: "hinged",
          hinge,
          nominalWidth: "3ft0in",
          nominalHeight: "6ft8in",
          nominalThickness: "1-3/4in",
        }),
      );
      assert.equal(door.affordance("hinge").kind, "hinge");
      const aperture = door.affordance("aperture");
      near(aperture.height!, 80 * IN, `${hinge} height`);
      near(aperture.frame.translation.x, (sign * 1.75 * IN) / 2, hinge);
    }
  });

  test("resists opening with its carried inertia, which grows with mass while friction does not", (): void => {
    const [light, heavy] = [25, 45].map((mass: number) => {
      const door = requireArchetypeFixture(
        AutoMovieArchetypeDoor.create({ mass }),
      );
      return {
        door,
        resistance: requireArchetypeFixture(
          AutoMovieArchetypeDoor.hingeResistance(door),
        ),
      };
    });
    const { door, resistance } = heavy!;
    const { width, thickness, force } = door.dimensions;
    const pin = door.affordance("hinge").frame.translation;
    const pull = door.affordance("pull").frame.translation;
    // The leaf alone bounds the carried inertia below, the whole door above.
    const leaf: number =
      (door.masses["leaf"]! * (width! ** 2 + thickness! ** 2)) / 3;
    const whole: number = requireArchetypeFixture(
      door.moment(pin, { x: 0, y: 1, z: 0 }),
    );
    assert.ok(resistance.inertia > leaf && resistance.inertia < whole);
    near(resistance.inertia / light!.resistance.inertia, 45 / 25, "mass ratio");
    near(
      resistance.frictionTorque,
      force! * Math.hypot(pull.x - pin.x, pull.z - pin.z),
      "friction",
    );
    assert.equal(resistance.frictionTorque, light!.resistance.frictionTorque);
  });

  test("refuses a sliding door's hinge resistance", (): void => {
    const sliding = requireArchetypeFixture(
      AutoMovieArchetypeDoor.create(
        { kind: "sliding", latchBackset: "2-3/4in" },
        31,
      ),
    );
    assert.ok(!AutoMovieArchetypeDoor.hingeResistance(sliding).success);
  });
});

describe("a gate", (): void => {
  for (const [kind, cabinet] of [
    ["turnstile", 0.965],
    ["speedGate", 1.035],
  ] as const)
    test(`draws a ${kind}'s published lane widths on its ${cabinet} m cabinets`, (): void => {
      const widths = new Set<string>();
      for (let seed: number = 0; seed < 100; ++seed) {
        const gate = requireArchetypeFixture(
          AutoMovieArchetypeGate.create({ kind }, seed),
        );
        const lane =
          kind === "turnstile"
            ? gate.affordance("passage").width!
            : span(gate, "x", ["cabinet-left"])[0] -
              span(gate, "x", ["cabinet-right"])[1];
        widths.add(lane.toFixed(3));
      }
      assert.deepEqual(
        [...widths].sort(),
        kind === "turnstile"
          ? ["0.457", "0.508", "0.559"]
          : ["0.615", "0.915"],
      );
      const gate = requireArchetypeFixture(
        AutoMovieArchetypeGate.create({ kind }, 11),
      );
      near(span(gate, "y")[1], cabinet, "cabinet top");
      near(gate.affordance("passage").height!, cabinet, "passage height");
      if (kind === "turnstile") {
        const [low, high] = span(gate, "y", ["arm"]);
        near((low + high) / 2, 0.838, "arm height");
        near(
          span(gate, "x", ["arm"])[1] - span(gate, "x", ["cabinet-right"])[1],
          0.416,
          "arm length",
        );
      } else {
        const [low, high] = span(gate, "y", ["wing-left", "wing-right"]);
        near(low, 0.2, "wing foot");
        near(high, 0.94, "wing top");
      }
    });
});

describe("a saloon door", (): void => {
  test("hangs 40 in leaves of 3/4 in at half the opening, 125 degrees each way", (): void => {
    const doors = requireArchetypeFixture(
      AutoMovieArchetypeSaloonDoor.create({}, 4),
    );
    for (const [along, size] of [
      ["x", doors.affordance("passage").width! / 2],
      ["y", 40 * IN],
      ["z", 0.75 * IN],
    ] as const) {
      const [low, high] = span(doors, along, ["leaf-left"]);
      near(high - low, size, along);
    }
    for (const id of ["leftLeaf", "rightLeaf"] as const) {
      assert.equal(doors.affordance(id).travel, 125, id);
      assert.equal(doors.affordance(id).reverse, 125, id);
    }
  });
});

describe("a roof hatch", (): void => {
  test("hinges its cover at the 12 in curb's outer top edge", (): void => {
    const hatch = requireArchetypeFixture(
      AutoMovieArchetypeHatch.create({}, 3),
    );
    const hinge = hatch.affordance("hinge");
    near(hinge.frame.translation.y, 12 * IN, "hinge height");
    near(
      hinge.frame.translation.z,
      span(hatch, "z", ["curb-hinge"])[0],
      "outer face",
    );
    assert.deepEqual(hinge.parts, ["cover"]);
    assert.equal(hatch.affordance("push").rides, "hinge");
    near(hatch.affordance("opening").width!, 30 * IN, "opening length");
    near(hatch.affordance("opening").height!, 36 * IN, "opening width");
  });
});

describe("a window", (): void => {
  test("refuses a pane calibration that is not positive", (): void => {
    for (const fractureEnergy of [0, -1])
      assert.ok(
        !AutoMovieArchetypeWindow.create({ kind: "casement", fractureEnergy })
          .success,
        `${fractureEnergy}`,
      );
  });

  test("states the 25 ft-lb bag test in joules", (): void => {
    near(
      AutoMovieArchetypeWindow.BREAKING,
      25 * 0.3048 * 0.45359237 * 9.80665,
      "joules",
    );
  });

  for (const kind of AutoMovieArchetypeWindow.KINDS)
    test(`moves what is left of a broken ${kind} window as it moved whole`, (): void => {
      const window = requireArchetypeFixture(
        AutoMovieArchetypeWindow.create({ kind, fractureEnergy: 50 }),
      );
      const { remainder } = requireArchetypeFixture(
        window.broken({ energy: 50, momentum: { x: 0, y: 0, z: 0 } }),
      )!;
      assert.deepEqual(
        remainder!.affordances.map(({ id }) => id),
        ["sash", "handle", "sill", "aperture"],
      );
      const travel: number =
        kind === "casement" ? 90 : window.dimensions.travel!;
      const opened = requireArchetypeFixture(
        window.articulate({ sash: travel }),
      );
      const frame = requireArchetypeFixture(
        remainder!.articulate({ sash: travel }),
      );
      for (const part of frame.parts)
        assert.ok(
          vclose(
            part.transform!.translation,
            opened.parts.find(({ id }) => id === part.id)!.transform!
              .translation,
            1e-10,
          ),
          part.id,
        );
    });
});
