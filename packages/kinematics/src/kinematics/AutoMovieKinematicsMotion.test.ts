import type {
  IAutoMovieCompilerMotion,
  IAutoMoviePlacedContinuity,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMotion } from "../index";
import { viewPieces } from "../internal/motion-measuring/viewPieces";
import { placeFixed } from "../internal/surface-rolling/placeFixed";
import { drawWheel } from "../internal/test/drawWheel";
import { playStated } from "../internal/test/playStated";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";
import { createBlockRig } from "../internal/test/trial/createBlockRig";

const unexpected = (): never => assert.fail("Binding must not prepare any physical stream.");
const physics: IAutoMovieCompilerMotion["physics"] = Object.freeze({
  effect: unexpected, effects: unexpected, fluid: unexpected,
});

test("binding preserves inherited operations and isolates later replacements", () => {
  class Streams {
    public calls = 0;
    public effects(): never {
      ++this.calls;
      throw new Error("original");
    }
    public effect = unexpected;
    public fluid = unexpected;
  }
  const streams = new Streams();
  const direct = AutoMovieKinematicsMotion.create(streams);
  const installed = AutoMovieKinematicsMotion.install(streams);
  assert.equal(streams.calls, 0);
  streams.effects = unexpected;
  for (const family of [direct, installed()]) {
    assert.ok(Object.isFrozen(family.physics));
    assert.throws(() => family.physics.effects({
      type: "shot", shot: "test", fixedStepSeconds: 1, recipes: [], cues: [], zones: [],
    }), /original/);
  }
  assert.equal(streams.calls, 2);
});

test.each([8, 16])("%i default continuity checks read only observable steps and retain ordered findings", (count) => {
  for (const family of [AutoMovieKinematicsMotion.create(physics), AutoMovieKinematicsMotion.install(physics)()]) {
    const { continuity } = family.audit.inspection;
    const origin = {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: -1, y: 1, z: 1 },
    };
    let reads = 0;
    let distance = 3;
    const step = {
      kind: "step",
      path: "load",
      boundary: "continuous",
      get before() {
        ++reads;
        return { seconds: 0, transform: origin };
      },
      get after() {
        ++reads;
        return { seconds: 1, transform: {
          ...origin,
          translation: { ...origin.translation, x: distance },
          rotation: { x: 0, y: 1, z: 0, w: 0 },
        } };
      },
      maxDistance: 2,
      maxAngle: 1,
    } as const;
    for (const boundary of ["cut", "discontinuity", "unavailable"] as const)
      for (let i = 0; i < count; ++i) {
        const answer = continuity({
          kind: "step", path: "load", boundary,
          get before() { return step.before; },
          get after() { return step.after; },
        });
        assert.equal(answer.value.type, boundary === "unavailable" ? "unsupported" : "excluded");
      }
    assert.equal(reads, 0);
    const first = continuity(step);
    assert.ok(first.value.type === "checked");
    assert.deepEqual(first.value.violations.map(({ path }) => path), ["load.distance", "load.angle"]);
    assert.deepEqual(first.value.motion, { distance: 3, angle: Math.PI });
    distance = 2;
    for (let i = 0; i < count; ++i) {
      const result = continuity(step);
      assert.ok(result.value.type === "checked");
      assert.deepEqual(result.value.violations.map(({ path }) => path), ["load.angle"]);
    }
    distance = 3;
    assert.deepEqual(continuity(step), first);
    assert.equal(reads, 2 * (count + 2));
    assert.equal(continuity({ kind: "custody", path: "case", holder: null, allowed: [null] }).value.type, "checked");
    assert.equal(continuity({ kind: "transform", path: "beam", observation: { kind: "present", transform: origin } }).success, true);
  }
});

test.each([8, 16])("%i direct or installed families share only the frozen physics operations", (count) => {
  const observed: IAutoMoviePlacedContinuity.IProps[] = [];
  const check = (input: IAutoMoviePlacedContinuity.IProps): IAutoMoviePlacedContinuity.IResult => {
    observed.push(input);
    return { success: true, value: { type: "excluded" } };
  };
  const direct = AutoMovieKinematicsMotion.create(physics, check);
  const bind = AutoMovieKinematicsMotion.install(physics, check);
  const installed = bind();
  assert.notEqual(direct, installed);
  assert.notEqual(direct.audit.inspection, installed.audit.inspection);
  assert.equal(direct.audit.inspection.continuity, check);
  assert.ok(Object.isFrozen(direct.physics));
  for (const name of ["fluid", "effect", "effects"] as const)
    assert.equal(Reflect.set(direct.physics, name, undefined), false);
  const maps = new Set([direct.physics]);
  for (let i = 0; i < count; ++i) {
    const other = i % 2 ? AutoMovieKinematicsMotion.create(physics, check) : AutoMovieKinematicsMotion.install(physics, check)();
    maps.add(other.physics);
    assert.notEqual(other.audit, direct.audit);
    assert.equal(bind(), installed);
    assert.equal(bind().audit.inspection, installed.audit.inspection);
  }
  assert.equal(maps.size, 1);
  assert.equal(observed.length, 0);

  // The binding receives placed observations. The caller owns both rigs.
  const block = createBlockRig({ id: "crate", half: { x: 1, y: 1, z: 1 }, mass: 1, sites: [] });
  const { staging, motion } = playStated({
    end: 1, statements: [], bodies: [
      { id: "slide", rig: block, place: [[0, 2], 0, 0] },
      { id: "turn", rig: drawWheel({ kind: "cylinder", radius: 0.25 }), values: { "hub.turn": [0, 90] } },
    ],
  });
  const pieces = viewPieces(staging, motion);
  const endpoint = (body: number, seconds: number): IAutoMoviePlacedContinuity.IEndpoint => {
    const placed = placeFixed(staging, pieces, { body, link: body, transform: TRIAL_ORIGIN },
      seconds, seconds === 0 ? "right" : "left");
    assert.ok(typeof placed !== "string");
    const { position: translation, rotation } = placed.at;
    return { seconds, transform: { translation, rotation, scale: { x: 1, y: 1, z: 1 } } };
  };
  for (const [body, family] of [direct, installed].entries()) {
    const request = {
      kind: "step" as const, boundary: "cut" as const, path: staging.bodies[body]!.id,
      before: endpoint(body, 0), after: endpoint(body, 1),
    };
    if (body === 0) assert.equal(request.after.transform.translation.x, 2);
    else assert.notDeepEqual(request.before.transform.rotation, request.after.transform.rotation);
    assert.deepEqual(family.audit.inspection.continuity(request), { success: true, value: { type: "excluded" } });
    assert.equal(observed[body], request);
  }
  assert.equal(observed.length, 2);
});
