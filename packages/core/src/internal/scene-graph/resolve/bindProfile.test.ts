import { AutoMovieCoreResolve } from "../../../resolve/AutoMovieCoreResolve";
import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieChannelLimit,
  IAutoMovieDriver,
  IAutoMovieIKDriver,
  IAutoMovieProfile,
  IAutoMovieProfileBinding,
} from "@automovie/interface";

import { bindProfile } from "./bindProfile";

test("qualifies semantic nodes while keeping global pointers and bound data in place", () => {
  const lower = [-0.5];
  const global: IAutoMovieChannelLimit["channel"] = {
    kind: "pointer",
    pointer: "/stage/dimmer",
    valueType: "scalar",
  };
  const limit: IAutoMovieChannelLimit = {
    channel: { kind: "node", node: "pivot", path: "translation" },
    min: lower,
    max: null,
  };
  const copy: IAutoMovieDriver = {
    type: "copy",
    source: "handle",
    owner: "pivot",
    translation: true,
    rotation: false,
    scale: false,
    influence: 0.5,
  };
  const profile: IAutoMovieProfile = {
    id: "lever",
    name: "Lever",
    limits: [limit, { channel: global, min: null, max: null }],
    drivers: [
      copy,
      {
        type: "driven",
        output: { kind: "node", node: "handle", path: "weights" },
        source: global,
        inRange: { from: 0, to: 1 },
        outRange: { from: 1, to: 0 },
      },
    ],
  };
  const binding: IAutoMovieProfileBinding = {
    profile: profile.id,
    boneMap: { pivot: "center", handle: "lever-end" },
  };
  const bound = AutoMovieCoreResolve.bindProfile({ profile, binding, nodePrefix: "rig/" });

  assert.deepEqual(bound.limits[0], {
    channel: { kind: "node", node: "rig/center", path: "translation" },
    min: [-0.5],
    max: null,
  });
  assert.notStrictEqual(bound.limits[0], limit);
  assert.strictEqual(bound.limits[0]?.min, lower);
  assert.strictEqual(bound.limits[1]?.channel, global);
  assert.deepEqual(bound.drivers[0], { ...copy, owner: "rig/center", source: "rig/lever-end" });

  const driven = bound.drivers[1];
  assert.equal(driven?.type, "driven");
  assert.deepEqual(driven.output, { kind: "node", node: "rig/lever-end", path: "weights" });
  assert.strictEqual(driven.source, global);
  assert.equal(copy.source, "handle");
});

test("maps each IK reference and keeps a pole without a node", () => {
  const ik: IAutoMovieIKDriver = {
    type: "ik",
    solver: "twoBone",
    chain: ["shoulder", "wrist"],
    goal: "goal",
    pole: { node: "elbow", angle: 15 },
    iterations: null,
    influence: 1,
  };
  const profile: IAutoMovieProfile = {
    id: "reach",
    name: "Reach",
    limits: [],
    drivers: [ik, { ...ik, pole: { node: null, angle: 30 } }],
  };
  const bound = bindProfile({
    profile,
    binding: {
      profile: "reach",
      boneMap: { shoulder: "a", wrist: "b", goal: "c", elbow: "d" },
    },
  });
  assert.deepEqual(bound.drivers, [
    { ...ik, chain: ["a", "b"], goal: "c", pole: { node: "d", angle: 15 } },
    { ...ik, chain: ["a", "b"], goal: "c", pole: { node: null, angle: 30 } },
  ]);
});

test("refuses a foreign profile, a missing semantic key and an inherited key", () => {
  const profile: IAutoMovieProfile = {
    id: "lever",
    name: "Lever",
    limits: [],
    drivers: [
      {
        type: "copy",
        owner: "pivot",
        source: "handle",
        translation: true,
        rotation: false,
        scale: false,
        influence: 1,
      },
    ],
  };
  const apply = (binding: IAutoMovieProfileBinding) => bindProfile({ profile, binding });
  assert.throws(
    () => apply({ profile: "hinge", boneMap: { pivot: "a", handle: "b" } }),
    /binding targets profile "hinge".*applied to "lever"/,
  );
  assert.throws(
    () => apply({ profile: "lever", boneMap: { pivot: "a" } }),
    /no boneMap entry for "handle"/,
  );
  const copy = profile.drivers[0]!;
  assert.equal(copy.type, "copy");
  copy.source = "toString";
  assert.throws(
    () => apply({ profile: "lever", boneMap: { pivot: "a" } }),
    /no boneMap entry for "toString"/,
  );
});

test("maps aim and parent references and binds own prototype-named keys", () => {
  const profile: IAutoMovieProfile = {
    id: "look",
    name: "Look",
    limits: [],
    drivers: [
      {
        type: "aim",
        owner: "constructor",
        target: "__proto__",
        aimAxis: { x: 0, y: 0, z: 1 },
        upAxis: { x: 0, y: 1, z: 0 },
        worldUp: { x: 0, y: 1, z: 0 },
        influence: 1,
      },
      {
        type: "parent",
        owner: "__proto__",
        parent: "constructor",
        translation: true,
        rotation: false,
        scale: false,
      },
    ],
  };
  // A JSON-parsed bone map declares `__proto__` as an own key.
  const boneMap: Record<string, string> = JSON.parse('{"constructor":"head","__proto__":"target"}');
  const bound = bindProfile({ profile, binding: { profile: "look", boneMap }, nodePrefix: "a/" });
  assert.deepEqual(
    bound.drivers.map((driver) =>
      driver.type === "aim" ? [driver.owner, driver.target] : driver.type === "parent" ? [driver.owner, driver.parent] : [],
    ),
    [["a/head", "a/target"], ["a/target", "a/head"]],
  );
});
