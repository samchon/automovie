import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { IBoneTree } from "./IBoneTree";
import type { IStandingBodies } from "./IStandingBodies";
import { declareBoneTree } from "./declareBoneTree";
import { declareStandingBodies } from "./declareStandingBodies";
import { placedPort } from "./placedPort";

for (const count of [8, 16]) {
  test(`places child ports in one reading of each of ${count} bone offsets`, () => {
    let offsets = 0;
    const bones: Record<string, IBoneTree.IBone> = { root: {} };
    for (let i = 1; i < count; i++)
      bones[`b${i}`] = {
        parent: i === 1 ? "root" : `b${i - 1}`,
        get at(): IStandingBodies.Point {
          offsets++;
          return [0, i, 0];
        },
      };
    const tree = declareBoneTree({ base: "root", bones });
    for (let i = 1; i < count; i++) {
      const parent = i === 1 ? "root" : `b${i - 1}`;
      const frame = tree.uses[parent]!.part;
      assert.ok(frame.type === "frame");
      assert.deepEqual(frame.ports[`bone/b${i}`], placedPort({ at: [0, i, 0] }));
      assert.deepEqual(tree.joins[`bone/b${i}`], AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(parent, `bone/b${i}`), AutoMovieArchetypePart.ref(`b${i}`, `b${i}`)));
    }
    assert.equal(offsets, count - 1);
  });

  test(`places joints, mounts and web ports once across ${count} bodies`, () => {
    let parents = 0;
    let carriers = 0;
    let anchors = 0;
    const bodies: Record<string, IStandingBodies.IBody> = {};
    const joints: Record<string, IStandingBodies.IJoint> = {};
    const mounts: Record<string, IStandingBodies.IMount> = {};
    const lines: IStandingBodies.IWeb["lines"][number][] = [];
    for (let i = 0; i < count; i++) {
      const name = `b${i}`;
      bodies[name] = {};
      if (i > 0)
        joints[`j${i}`] = {
          type: "hinge",
          get parent() {
            parents++;
            return "b0";
          },
          child: name,
          at: [0, i, 0],
          range: [0, 90],
        };
      mounts[`m${i}`] = {
        get body() {
          carriers++;
          return name;
        },
        part: AutoMovieArchetypePart.frame({ base: placedPort({ accepts: "base" }) }),
      };
      lines.push([0, 1].map((x) => ({
        get on() {
          anchors++;
          return name;
        },
        at: [x, i, 0] as const,
      })));
    }
    const assembly = declareStandingBodies({ base: "b0", bodies, joints, mounts, webs: { sheet: { lines } } });
    const base = assembly.uses.b0!.part;
    assert.ok(base.type === "frame");
    for (let i = 0; i < count; i++) {
      const name = `b${i}`;
      const frame = assembly.uses[name]!.part;
      assert.ok(frame.type === "frame");
      assert.deepEqual(frame.ports.web, placedPort({}));
      assert.deepEqual(frame.ports[`mount/m${i}`], placedPort({}));
      assert.deepEqual(assembly.webs!.sheet!.lines[i]![1]!.at, AutoMovieArchetypePart.ref(name, "web"));
      if (i === 0) continue;
      assert.deepEqual(base.ports[`joint/j${i}`], placedPort({ at: [0, i, 0] }));
      assert.deepEqual(frame.ports[`joint/j${i}`], placedPort({ at: [0, i, 0], accepts: "base" }));
      assert.deepEqual(assembly.controls![`j${i}`], { joint: `j${i}` });
    }
    assert.deepEqual({ parents, carriers, anchors }, { parents: count - 1, carriers: count, anchors: 2 * count });
  });
}
