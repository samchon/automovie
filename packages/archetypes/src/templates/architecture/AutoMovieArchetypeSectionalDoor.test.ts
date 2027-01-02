import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { playOpening } from "../../internal/test/archetypes/playOpening";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeSectionalDoor } from "./AutoMovieArchetypeSectionalDoor";

test("preserves physical mass, sites, and lift motion across low and high detail", () => {
  const part = AutoMovieArchetypeSectionalDoor.part();
  assertPartDetail(part, {
    label: "sectionalDoor",
    ports: ["panel0", "grip0", "passage"],
    state: { lift: 0.6 },
  });
});

test("lifts stacked panels and handle around the overhead bend while fixing passage", () => {
  for (const [panels, radius] of [
    [4, 0.28],
    [5, 0.28],
    [6, 0.28],
    [5, 0.19],
    [5, 0.45],
  ] as const) {
    const params = {
      width: 2.8,
      height: 2.5,
      thickness: 0.05,
      mass: 120,
      build: {
        panels,
        joint: 0.005,
        radius,
        track: 0.06,
        side: 0.02,
        handle: { above: 0.18, height: 0.04, width: 0.2, depth: 0.05 },
      },
    };
    readPart(AutoMovieArchetypeSectionalDoor.part(params), (door) => {
      assertNear(door.weigh().mass, params.mass, "total mass");
      for (const lift of [0, 0.3, 1.15, 1.8, 2.3]) {
        door.shifts("passage", { lift }, [0, 0, 0]);
        const hinge = (i: number, end: -1 | 1) => {
          const { at, out } = door.port(`panel${i}`, { lift });
          const offset = (end * params.height) / (2 * panels);
          return [
            at[0],
            at[1] - params.thickness * out[1] + offset * out[2],
            at[2] - params.thickness * out[2] - offset * out[1],
          ] as const;
        };
        for (let i = 1; i < panels; ++i) {
          assertTriple(hinge(i - 1, 1), hinge(i, -1), `hinge ${i} at ${lift} m, radius ${radius}`);
        }
      }
      const top = door.port(`panel${panels - 1}`, { lift: 2.3 });
      assertTriple(top.out, [0, 1, 0], "outside face looks up under the ceiling");
      assert.ok(
        Math.abs(top.at[1] - (params.height + radius + params.thickness)) <= 1e-6,
        `outside face at the track crown: ${top.at[1]} instead of ${params.height + radius + params.thickness}`,
      );
      assert.ok(top.at[2] < -1.5);
    });
  }
});

test("stages the sectional lift through the bend to its stop and back", () => {
  const params = {
    width: 2.8,
    height: 2.5,
    thickness: 0.05,
    mass: 120,
    build: {
      panels: 5,
      joint: 0.005,
      radius: 0.28,
      track: 0.06,
      side: 0.02,
      handle: { above: 0.18, height: 0.04, width: 0.2, depth: 0.05 },
    },
  };
  const fixture = openPartFixture({ door: AutoMovieArchetypeSectionalDoor.part(params) });
  try {
    const stop = params.height - params.build.handle.above - params.build.handle.height / 2;
    const rig = { type: "reference", target: "part-model", id: "door" } as const;
    const rows = [0, stop, 0].map((value) => [{ of: "lift", value }]);
    const { read, met, errors, message } = playOpening(fixture.compiler, rig, rows, rig.target);
    assert.deepEqual(errors, [], message);
    assert.ok(met, message);
    assertNear(read("lift", 0), 0, "shut");
    assertNear(read("lift", 1), stop, "open to the handle");
    assertNear(read("lift", 2), 0, "shut again");
    let previous = 0;
    for (const second of [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]) {
      const lift = read("lift", second);
      assert.ok(second <= 1 ? lift > previous : lift < previous, message);
      assert.ok(lift >= -1e-9 && lift <= stop + 1e-9, message);
      previous = lift;
    }
  } finally {
    fixture.close();
  }
});

test("keeps adjacent sectional panels clear through the overhead turn", () => {
  const params = {
    width: 2.8,
    height: 2.5,
    thickness: 0.05,
    mass: 120,
    build: { panels: 5, joint: 0.005, radius: 0.28, track: 0.06, side: 0.02 },
  };
  const fixture = openPartFixture({ door: AutoMovieArchetypeSectionalDoor.part(params) });
  try {
    const ref = { target: "part-model", id: "door" } as const;
    const part = requireArchetypeFixture(
      fixture.compiler.model.prepare(ref, { tables: ["gap", "extent"], sites: [] }),
    );
    const { parts } = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
    const rig = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "statedRig" }));
    const channel = rig?.channels?.find(({ id }) => id.endsWith("lift"));
    assert.ok(channel);
    const faces = parts.filter(({ id }) => id.includes("panel")).map(({ id }) => id);
    assert.equal(faces.length, 5);
    for (const lift of [0, 0.3, 0.9, 1.8, 2.3]) {
      for (let i = 1; i < faces.length; ++i) {
        const { metres } = requireArchetypeFixture(
          part.read({
            type: "gap",
            state: { [channel.id]: [lift] },
            from: [faces[i - 1]!],
            to: [faces[i]!],
          }),
        );
        assert.ok(
          metres >= params.build.joint * Math.SQRT1_2 - 1e-6 && metres <= params.build.joint + 1e-6,
          `panels ${i - 1} and ${i} at ${lift} m: ${metres} m`,
        );
      }
    }
  } finally {
    fixture.close();
  }
});

test("refuses non-integer panel counts and handles taller than one panel", () => {
  const size = { width: 2.8, height: 2.5, thickness: 0.05, mass: 120 };
  refusePart(AutoMovieArchetypeSectionalDoor.part({ ...size, build: { panels: 4.5 } }), /panels/i);
  refusePart(
    AutoMovieArchetypeSectionalDoor.part({
      ...size,
      build: { panels: 5, handle: { above: 0.52, height: 0.04, width: 0.2, depth: 0.05 } },
    }),
    /handle/i,
  );
});
