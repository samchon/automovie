import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentCollisionWorld,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IBinding } from "../binding/IBinding";
import { exposure } from "../camera/exposure";
import { placeCamera } from "../camera/placeCamera";
import { projection } from "../camera/projection";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { prepareStages } from "../staged/prepareStages";
import { postMotion } from "../test/staged/postMotion";
import type { IShotReader } from "./IShotReader";
import { prepareShot } from "./prepareShot";

const mount = ["cab", "mount"] as const;
const safe = ["cab", "safe"] as const;
const carrier = ["car"] as const;

function frame(x: number): IAutoMovieRigidTransform {
  return { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

test("the picture, listener camera and region reader use the same side of a riding change", (): void => {
  for (const baseRides of [true, false]) {
    const shot = prepare(baseRides, "track");
    for (const [second, side, changed] of [
      [2, "right", false], [1, "right", true], [1, "left", false],
      [1.5, "right", true], [2, "left", true], [0.5, "right", false],
    ] as const) {
      const rides = changed !== baseRides;
      const expected = frame(rides ? 3 + second : 10);
      const picture = shot.read(second, side);
      const listener = shot.camera(second, side);
      assert.ok(picture.success && listener.success);
      assert.deepEqual(picture.value.camera, expected);
      assert.deepEqual(listener.value.camera, expected);
      assert.equal(shot.probe?.(second, side).success, true);
      assert.deepEqual(shot.follow?.(second, side)?.environmentPoints?.(mount), [expected.position]);
      assert.equal(shot.ridingAt?.(second, side)?.ridingCount ?? 0, rides ? 1 : 0);
    }
  }
});

test("the held pose uses the opening layout while push follows the playback grid", (): void => {
  const held = prepare(false, "hold");
  for (const second of [2.5, 1.5, 0.5]) {
    const picture = held.read(second);
    assert.ok(picture.success);
    assert.deepEqual(picture.value.camera, frame(4.5));
    assert.deepEqual(held.camera(second).value?.camera, frame(4.5));
  }
  const pushed = prepare(false, "track", true);
  for (const [second, x] of [[1, 2], [1.5, 2.5]] as const) {
    const push = pushed.pushAt(second);
    assert.ok(push?.sweep?.type === "hit" && push.position);
    assert.equal(push.sweep.obstacle, "post/post");
    // The safe anchor is one metre behind the moving post. The camera stops
    // before the post's 0.2 m sphere plus its own 0.1 m radius.
    assert.ok(push.position.x < x - 0.3 && push.position.x >= x - 0.305);
    assert.deepEqual(pushed.camera(second).value?.camera.position, push.position);
    assert.deepEqual(pushed.read(second).value?.camera.position, push.position);
  }
  assert.deepEqual(pushed.pushAt(2, "left"), pushed.pushAt(1.5));
  assert.equal(pushed.pushAt(2, "right")?.sweep?.type, "clear");
  assert.deepEqual(pushed.pushAt(2)?.position, frame(10).position);

  const heldPush = prepare(false, "hold", true);
  assert.deepEqual(heldPush.pushAt(0.5)?.position, frame(4.5).position);
  assert.equal(heldPush.pushAt(1)?.sweep?.type, "hit");
  assert.deepEqual(heldPush.pushAt(2)?.position, frame(4.5).position);

  const stopped = prepare(true, "track", true);
  const barrier = stopped.pushAt(1)?.sweep;
  assert.ok(barrier?.type === "hit");
  assert.equal(barrier.obstacle, "barrier");
  const moving = stopped.staged.links(1, "left");
  const still = stopped.staged.links(1, "right");
  assert.ok(moving.success && still.success);
  assert.deepEqual(moving.value.solids.map(({ id }) => id), ["post/post"]);
  assert.deepEqual(still.value.solids.map(({ id }) => id), ["post/post", "barrier"]);
  assert.equal(stopped.staged.links(2, "left"), still);
  assert.equal(stopped.staged.links(1.5), still);
});

function prepare(baseRides: boolean, mode: "track" | "hold", push = false): IShotReader {
  const base = baseRides ? "moving" : "still";
  const other = baseRides ? "still" : "moving";
  const declaration: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "yard", entries: [],
    axes: { cab: ["still", "moving"] }, choices: { cab: base },
    space: {
      type: "space", id: "yard", places: [],
      children: [{
        name: "cab", ride: { part: carrier },
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        space: { type: "space", id: "cab", places: [] },
      }],
    },
  };
  const motion = {
    ...postMotion(frame(1).position, frame(1).position),
    environmentStates: [
      { from: 1, choices: { '["yard"]': { cab: other } } },
      { from: 2, choices: { '["yard"]': { cab: base } } },
    ],
  };
  const selection = { target: "staging", id: "test" } as const;
  const binding: IBinding = {
    selection: { target: "shot", id: "cab" },
    scene: { target: "scene", id: "trip" }, sceneName: null,
    environment: { target: "environment", id: "yard" },
    models: [], before: [],
    range: { start: exactSeconds(0), end: exactSeconds(3), events: [] },
    staging: {
      selection, asked: { staging: selection }, grounds: new Set(),
      replaces: new Map([["post", { path: carrier, iterations: [] }]]),
      tolerance: { distance: 0.005, angle: 0.1, time: 0.001 },
      compiled: {
        motion,
        report: {
          type: "staging-report", staging: "test", motion: motion.digest, asked: [],
          statements: [], corrections: null, limits: [], pairs: [], comfort: null, rounds: [],
        },
      },
    },
    shot: {
      type: "shot", id: "cab", name: null, lightSet: null,
      source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 3 } },
      subjects: [{
        id: "cab", frames: [{ type: "body", body: "post", frame: "base" }],
        environment: [{ path: mount }], hard: null, dead: null,
      }],
      placement: { type: "fixed", frame: frame(0), anchor: mount },
      solve: mode === "hold" ? { type: "hold", seconds: 1.5 } : { type: "track" },
      clearance: push
        ? { type: "push", radius: 0.1, safe: { type: "anchor", anchor: safe } }
        : { type: "refuse", radius: 0.1 },
      focus: { type: "distance", metres: 4 },
      exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
      lens: { focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
    },
  };

  let retained = false;
  function layout(key: string): IAutoMovieCompiledEnvironment {
    assert.equal(retained, false);
    return {
      id: "yard", key, scope: [], spaces: [],
      placements: [{
        id: "car", entryId: "car", path: carrier, iterations: [], frame: frame(0),
        model: null, bounds: null, anchored: false, anchoredParts: [],
      }],
    };
  }
  function anchor(environment: IAutoMovieCompiledEnvironment, path: readonly string[]) {
    assert.equal(retained, false);
    const moving = environment.key === "moving";
    return { path, frame: frame(path[1] === "safe" ? (moving ? -1 : 9) : (moving ? 2 : 10)) };
  }
  const request = {
    run: () => assert.fail("The declaration is retained."),
    environment: {
      compile: (input: IAutoMovieEnvironmentDeclaration) => ({
        success: true, value: layout(input.choices?.cab ?? base),
      }),
      collisionWorld: (stage: IAutoMovieCompiledEnvironment) => {
        assert.equal(retained, false);
        const world: IAutoMovieEnvironmentCollisionWorld = {
          key: stage.key, movable: [],
          anchored: baseRides && stage.key === "still" ? [{
            id: "barrier", entryId: "barrier", partId: null,
            anchored: true, material: null, frame: frame(9.5),
            geometry: { kind: "sphere", radius: 0.1 },
            bounds: {
              min: { x: 9.4, y: -0.1, z: -0.1 },
              max: { x: 9.6, y: 0.1, z: 0.1 },
            },
          }] : [],
        };
        return { success: true, value: world };
      },
      anchor: ({ environment, path }: { environment: IAutoMovieCompiledEnvironment; path: readonly string[] }) =>
        ({ success: true, value: anchor(environment, path) }),
      anchors: (stage: IAutoMovieCompiledEnvironment) => ({ success: true, value: [anchor(stage, mount)] }),
      prepareRiding: (stage: IAutoMovieCompiledEnvironment) => {
        assert.equal(retained, false);
        const reader: IAutoMovieCompilerEnvironment.IRidingReader = {
          bindings: stage.key === "moving" ? [{
            path: ["cab"], parentPath: null, part: carrier, port: null,
            restOffset: frame(0), carrier: frame(0), portFrame: null,
          }] : [],
          read: (environment) => ({ success: true, value: environment }),
        };
        return { success: true, value: reader };
      },
    },
  } as unknown as IAutoMovieCompilerRequest;
  const result = prepareShot(
    request,
    { ...prepareStages(request), declaration: () => ({ success: true, value: declaration }) },
    {
      projection: (_, input) => ({ success: true, value: projection(input) }),
      exposure: (_, input) => ({ success: true, value: exposure(input) }),
      placement: (_, input) => ({ success: true, value: placeCamera(input) }),
    },
    binding, [0.5, 1, 1.5, 2, 2.5], [0, 3], false,
  );
  assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
  assert.deepEqual(result.warnings ?? [], []);
  retained = true;
  return result.value;
}
