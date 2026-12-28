import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { FIRE_EXTINGUISHER_MODELS } from "../../../internal/handheld-accessories/FIRE_EXTINGUISHER_MODELS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeFireExtinguisher } from "./AutoMovieArchetypeFireExtinguisher";

/** Buckeye's 5 lb ABC spec sheet: 16 3/8 in tall on a 4 1/4 in cylinder. */
const HEIGHT: number = 0.416;
const CYLINDER: number = 0.108;

/** An author's own unit, of sizes no maker's row has. */
const SPECIMEN = {
  height: 0.6,
  width: 0.2,
  diameter: 0.15,
  kg: 11,
} as const;

const units = [
  ...AutoMovieArchetypeFireExtinguisher.CHOICES.kind.map((kind) => ({
    label: kind,
    params: { kind } as AutoMovieArchetypeFireExtinguisher.IPartParams,
    expected: FIRE_EXTINGUISHER_MODELS[kind],
  })),
  {
    label: "specimen",
    params: SPECIMEN as AutoMovieArchetypeFireExtinguisher.IPartParams,
    expected: { height: 0.6, width: 0.2, diameter: 0.15, mass: 11 },
  },
];

describe("AutoMovieArchetypeFireExtinguisher", (): void => {
  test("closes the hand on the carry handle's free run, from the valve's back face to the handle's end", (): void => {
    const fixture = openPartFixture({ unit: AutoMovieArchetypeFireExtinguisher.part({}) });
    try {
      const ref = { type: "reference", target: "part-model", id: "unit" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      const valve = archetypeExtent(reader, "z", partsOf("valve"));
      const handle = archetypeExtent(reader, "z", partsOf("handle"));
      const grip = affordances.find(({ id }) => id === "grip");
      assert.ok(grip !== undefined && grip.surface?.type === "line");
      const gripLength: number = Math.abs(
        grip.surface.points[1]!.x - grip.surface.points[0]!.x,
      );
      assert.ok(
        Math.abs(gripLength - (valve.low - handle.low)) <= 1e-12,
        "the free run",
      );
      assert.ok(
        Math.abs(grip.frame.translation.z - (valve.low + handle.low) / 2) <= 1e-12,
        "at its middle",
      );
      // One hand squeezes the lever to the handle: the hold is the pair's middle, the pair's span its opening.
      const pair = archetypeExtent(reader, "y", [...partsOf("handle"), ...partsOf("lever")]);
      assert.ok(
        Math.abs(grip.frame.translation.y - (pair.low + pair.high) / 2) <= 1e-12,
        "between the handle's underside and the lever's top",
      );
      assert.ok(
        Math.abs(2 * grip.surface.radius - pair.size) <= 1e-12,
        "opening over the squeezed pair",
      );
    } finally {
      fixture.close();
    }
  });

  test("stands the cylinder on the floor within the height and sprays from the horn ahead of the cylinder along +Z", (): void => {
    const fixture = openPartFixture({ unit: AutoMovieArchetypeFireExtinguisher.part({}) });
    try {
      const ref = { type: "reference", target: "part-model", id: "unit" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const cylParts = scene.parts
        .map(({ id }) => id)
        .filter((id) => id === "cylinder" || id.startsWith("cylinder:"));
      const y = archetypeExtent(reader, "y");
      assert.ok(Math.abs(y.low) <= 1e-12 && y.high <= HEIGHT + 1e-12, "within the height");
      assert.ok(Math.abs(archetypeExtent(reader, "x", cylParts).size - CYLINDER) <= 1e-12, "the cylinder");
      const nozzle = affordances.find(({ id }) => id === "nozzle");
      assert.ok(nozzle !== undefined);
      assert.ok(
        nozzle.frame.translation.z > archetypeExtent(reader, "z", cylParts).high,
        "ahead of the cylinder",
      );
      assert.ok(
        Math.abs(
          AutoMovieGeometryQuaternion.rotateVector(nozzle.frame.rotation, {
            x: 0,
            y: 1,
            z: 0,
          }).z - 1,
        ) <= 1e-12,
        "along +Z",
      );
    } finally {
      fixture.close();
    }
  });

  test("closes the lever onto the carrying handle at the end of its travel, for every unit", (): void => {
    const fixture = openPartFixture(
      Object.fromEntries(units.map((u) => [u.label, AutoMovieArchetypeFireExtinguisher.part(u.params)])),
    );
    try {
      for (const u of units) {
        const ref = { type: "reference", target: "part-model", id: u.label } as const;
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const joints = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "joints" }),
        );
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
        );
        const partsOf = (name: string): string[] =>
          scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
        const leverJoint = joints.find((j) => j.id === "lever");
        assert.ok(leverJoint !== undefined && leverJoint.axes[0]?.range !== null);
        const travel: number = leverJoint.axes[0]!.range![1];
        assert.ok(travel > 0, `${u.label} travel`);
        const pressed = { lever: [travel], pin: [0.04] } as const;
        const open = archetypeExtent(reader, "y", partsOf("lever"));
        const shut = archetypeExtent(reader, "y", partsOf("lever"), pressed);
        const handle = archetypeExtent(reader, "y", partsOf("handle"), pressed);
        assert.ok(shut.low < open.low, `${u.label} goes down`);
        assert.ok(Math.abs(shut.low - handle.high) <= 1e-6, `${u.label} meets the handle`);
        assert.ok(
          archetypeExtent(reader, "y", partsOf("web"), pressed).low > handle.high,
          `${u.label} web stays off the handle`,
        );
      }
    } finally {
      fixture.close();
    }
  });

  test("lets the lever's web rest on the pin until the pin is out", (): void => {
    const fixture = openPartFixture({ unit: AutoMovieArchetypeFireExtinguisher.part(SPECIMEN) });
    try {
      const ref = { type: "reference", target: "part-model", id: "unit" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      const web = archetypeExtent(reader, "x", partsOf("web"));
      const pin = archetypeExtent(reader, "x", partsOf("pin"));
      assert.ok(pin.low < web.low && pin.high > web.high, "the pin lies under it");
      assert.ok(
        Math.abs(
          archetypeExtent(reader, "y", partsOf("web")).low -
            archetypeExtent(reader, "y", partsOf("pin")).high,
        ) <= 1e-9,
        "touching",
      );
      const drawn = { pin: [0.04] } as const;
      assert.ok(archetypeExtent(reader, "x", partsOf("pin"), drawn).low > web.high, "clear once drawn");
      assert.ok(archetypeExtent(reader, "x", partsOf("pinRing"), drawn).low > 0.04, "with its ring");
    } finally {
      fixture.close();
    }
  });

  test("keeps every unit's height, width, cylinder and mass", (): void => {
    const fixture = openPartFixture(
      Object.fromEntries(units.map((u) => [u.label, AutoMovieArchetypeFireExtinguisher.part(u.params)])),
    );
    try {
      for (const u of units) {
        const ref = { type: "reference", target: "part-model", id: u.label } as const;
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
        );
        const partsOf = (name: string): string[] =>
          scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
        const near = (actual: number, expected: number, label: string): void =>
          assert.ok(
            Math.abs(actual - expected) <= 1e-9,
            `${u.label} ${label}: ${actual} is not ${expected}`,
          );
        near(archetypeExtent(reader, "y").size, u.expected.height, "height");
        near(archetypeExtent(reader, "z", [...partsOf("handle"), ...partsOf("horn")]).size, u.expected.width, "width");
        near(archetypeExtent(reader, "x", partsOf("cylinder")).size, u.expected.diameter, "cylinder");
        near(fixture.weigh(u.label).mass, u.expected.mass, "mass");
      }
    } finally {
      fixture.close();
    }
  });

  for (const [name, change, reason] of [
    ["height", { height: 0.08 }, /positive height below the head/],
    ["diameter", { diameter: 0 }, /positive diameter/],
    ["mass", { kg: 0 }, /positive totalKg in kilograms/],
  ] as const)
    test(`refuses an extinguisher with no cylinder ${name}`, () => {
      refusePart(AutoMovieArchetypeFireExtinguisher.part({ ...SPECIMEN, ...change }), reason);
    });

  test("refuses non-positive or degenerate extinguisher sizes", (): void => {
    for (const params of [
      { ...SPECIMEN, height: 0.08 },
      { ...SPECIMEN, diameter: 0 },
      { ...SPECIMEN, kg: 0 },
    ] as const) {
      refusePart(AutoMovieArchetypeFireExtinguisher.part(params), /positive|must be|mass|height|diameter/i);
    }
  });

  test("pulls the pin out sideways by its ring, and presses the lever by its tip behind the valve", (): void => {
    const fixture = openPartFixture({ unit: AutoMovieArchetypeFireExtinguisher.part({}) });
    try {
      const ref = { type: "reference", target: "part-model", id: "unit" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const joints = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "joints" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      const tip = affordances.find(({ id }) => id === "leverTip");
      const ring = affordances.find(({ id }) => id === "ring");
      const pinJoint = joints.find(({ id }) => id === "pin");
      assert.ok(tip !== undefined && ring !== undefined && pinJoint !== undefined);
      assert.ok(tip.frame.translation.z < archetypeExtent(reader, "z", partsOf("valve")).low, "behind the valve");
      assert.equal(tip.rides, "lever");
      assert.equal(ring.rides, "pin");
      assert.ok(
        ring.frame.translation.x > archetypeExtent(reader, "x", partsOf("pin")).high,
        "the ring hangs off the pin's end",
      );
      assert.equal(pinJoint.kind, "slider");
      assert.ok(
        Math.abs(
          AutoMovieGeometryQuaternion.rotateVector(
            pinJoint.rest.rotation,
            pinJoint.axes[0]!.direction,
          ).x - 1,
        ) <= 1e-12,
        "pulled along +X",
      );
    } finally {
      fixture.close();
    }
  });
});
