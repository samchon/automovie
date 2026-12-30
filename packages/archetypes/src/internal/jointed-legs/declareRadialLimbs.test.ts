import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareArchetype } from "../test/archetypes/prepareArchetype";
import { declareRadialLimbs } from "./declareRadialLimbs";

type Body = IAutoMovieModelDeclaration.IGroupBody<"length" | "metre">;

/** Project the stated lateral vector onto one metre before the joint normalises it. */
function probe(body: Body): Body {
  const joint = body.joints![0]!;
  assert.ok(joint.kind === "ball");
  const { x, y, z } = joint.lateral;
  assert.equal(z, 0);
  assert.ok(typeof x === "object" && typeof y === "object");
  assert.deepEqual(joint.flexion, { least: -10, most: 30 });
  const metre = { dimension: "metre" } as const;
  return {
    ...body,
    sites: [{
      id: joint.id + "Axis",
      at: {
        part: null,
        offset: {
          x: { operator: "*", left: x, right: metre },
          y: { operator: "*", left: y, right: metre },
          z: { operator: "*", left: z, right: metre },
        },
      },
    }],
    groups: body.groups?.map((group) => ({
      ...group, atFirst: probe(group.atFirst!), afterFirst: probe(group.afterFirst!),
    })),
  };
}

function declare(count: number, links: number, onRim = false) {
  const group = declareRadialLimbs<"length" | "metre">({
    count: { name: "limbs", value: count, least: 0, reason: "Whole limbs." },
    links: { name: "links", value: links, least: 1, reason: "Each limb begins with a link." },
    names: [{ part: "limb{limb}", joint: "root{limb}", ...(onRim ? { rides: "rim{limb}" } : {}) }],
    ...(onRim ? {
      attachment: {
        joints: [{
          id: "rim{limb}", kind: "slider" as const, at: { part: null },
          rides: null, carries: [], travel: 0.01,
        }],
      },
    } : {}),
    radius: 0.01,
    root: { along: 0, out: 0.1 },
    tip: { along: { dimension: "length" }, out: 0.2 },
    limits: { flexion: { least: -10, most: 30 } },
    color: "#000000",
  });
  const row = group.atFirst!.groups![0]!;
  const { model, reader, site } = prepareArchetype<string, "length" | "metre">({
    type: "model",
    id: "radial",
    name: "radial limbs",
    draw: {
      family: "radial", seed: 1,
      units: { length: "m", metre: "m" },
      fixed: { length: -1, metre: 1 },
    },
    parts: [],
    connections: [],
    groups: [{ ...group, atFirst: { groups: [{ ...row, cycle: row.cycle!.map(probe) }] } }],
    physics: { mass: 1, material: "skin" },
  }, { tables: ["pose"] });
  const joints = reader.joints.filter(({ kind }) => kind === "ball");
  return { model, joints, site };
}

test("radial flexion follows one declared direction per limb across all of its links", () => {
  const { joints, site } = declare(4, 3);
  assert.equal(joints.length, 12);
  const axes = joints.map(({ id }) => site(id + "Axis"));
  for (let i = 0; i < axes.length; i += 3) {
    assert.deepEqual(axes[i + 1], axes[i]);
    assert.deepEqual(axes[i + 2], axes[i]);
    assert.notDeepEqual(axes[i], axes[(i + 3) % axes.length]);
  }
});

test("chains each limb's links from its root to its tip", (): void => {
  for (const [count, links] of [[4, 3], [10, 1]] as const) {
    const { model, joints } = declare(count, links);
    const parts = new Set(model.parts.map(({ name }) => name));
    assert.equal(parts.size, count * links);
    assert.equal(joints.length, count * links);
    for (let limb = 1; limb <= count; limb++) {
      let previous: string | null = null;
      for (let link = 1; link <= links; link++) {
        const suffix = limb + (link === 1 ? "" : "Link" + link);
        const joint = joints.find(({ id }) => id === "root" + suffix);
        assert.ok(joint);
        assert.equal(joint.parent, previous);
        const cells = model.parts.filter(({ name }) => name === "limb" + suffix);
        assert.ok(cells.length);
        assert.deepEqual(new Set(joint.parts), new Set(cells.map(({ id }) => id)));
        previous = joint.id;
      }
    }
    if (links === 3) {
      assert.deepEqual([...parts].slice(3, 6), ["limb2", "limb2Link2", "limb2Link3"]);
      assert.deepEqual(joints.slice(3, 6).map(({ id }) => id), ["root2", "root2Link2", "root2Link3"]);
    }
  }
});

test("hangs each limb on the joint that is stated for its root", (): void => {
  const { joints } = declare(2, 2, true);
  assert.deepEqual(joints.map(({ parent }) => parent), ["rim1", "root1", "rim2", "root2"]);
});

test("flexes each limb about the level square to its own direction", (): void => {
  const { joints, site } = declare(4, 1);
  const outward = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
  assert.equal(joints.length, outward.length);
  joints.forEach((joint, index) => {
    const { x, y, z } = site(joint.id + "Axis");
    const [cosine, sine] = outward[index]!;
    assert.ok(Math.abs(-y - cosine) <= 1e-12);
    assert.ok(Math.abs(x - sine) <= 1e-12);
    assert.equal(z, 0);
    assert.deepEqual(joint.axes[0]!.range, [-10, 30]);
  });
});
