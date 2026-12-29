import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMoviePartScene } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentGate } from "../../index";
import { plainDoor } from "../../internal/test/place-changes/plainDoor";

test("reports two open thresholds from second three to four and keeps their motion", () => {
  using compiler = new AutoMovieCompiler();
  const rig = { type: "reference", target: "part-model", id: "gate" } as const;
  assert.ok(compiler.parts.replace([{ type: "part-model", id: rig.id, root: { part: plainDoor({}) } }]).success);
  const threshold = (name: string, x: number): AutoMovieEnvironmentGate.IThreshold => ({
    placement: { name, frame: { xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] }, use: { part: rig } },
    control: "swing", active: [10, 90],
  });
  const move = (
    body: string,
    keys: readonly (readonly [number, number, number])[],
  ): IAutoMoviePartScene["statements"][number] => ({
    type: "group", id: "group-" + body,
    statements: [
      ...keys.map(([second], index) => ({
        type: "instant" as const, id: body + index, at: { type: "second" as const, second },
      })),
      {
        type: "keys", id: "swing-" + body, body, pace: { type: "keyed" },
        keys: keys.map(([, value, rate], index) => ({
          at: { type: "instant", id: body + index },
          values: [{ of: "swing", value, rate }],
        })),
      },
    ],
  });
  const scene = (maxActive: number) => compiler.parts.scene({
    space: AutoMovieEnvironmentGate.compose({
      id: "airlock", thresholds: [threshold("outer", 0), threshold("inner", 2)], maxActive,
    }),
    bodies: ["outer", "inner"].map((name, i) => ({
      id: "body-" + name, fixed: true, rig, replaces: { path: [name], iterations: [] },
      start: {
        in: { type: "world" },
        place: { position: { x: i * 2, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    })),
    body: "body-outer", seconds: 5, attachments: [], bindings: [],
    tolerance: { distance: 0.001, time: 0.001, angle: 0.1 },
    statements: [
      move("body-outer", [[0, 90, 0], [4, 10, -80], [5, 0, 0]]),
      move("body-inner", [[0, 0, 0], [2, 0, 0], [3, 10, 80], [5, 90, 0]]),
    ],
    request: { controls: ["swing"], ports: [] },
  });
  const allowed = scene(2);
  assert.ok(allowed.success, JSON.stringify(!allowed.success && allowed.errors));
  allowed.value.close();
  const breach = scene(1);
  assert.equal(breach.success, false);
  assert.ok(breach.motion);
  assert.equal(breach.errors.length, 1, JSON.stringify(breach.errors));
  const { reason, value } = breach.errors[0]!;
  assert.match(reason, /outer\.swing/);
  assert.match(reason, /inner\.swing/);
  assert.ok(Array.isArray(value));
  assert.ok(nclose(value[0], 3, 0.001) && nclose(value[1], 4, 0.001));
  assert.equal(value[2], 1);
});
