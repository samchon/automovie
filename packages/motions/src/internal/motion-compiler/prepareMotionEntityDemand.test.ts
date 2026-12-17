import { vclose } from "@automovie/config";
import { AutoMovieCoreMotionFrame } from "@automovie/core";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionPose,
  IAutoMovieTransform,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindMotionEntity } from "./bindMotionEntity";
import type { IMotionEntityDemand } from "./IMotionEntityDemand";
import type { IMotionPoseProjection } from "./IMotionPoseProjection";
import type { IMotionRun } from "./IMotionRun";

type Read = IAutoMovieMotionEntityReader["root"];

/** The path at zero is exactly (0, height, 0) with an identity rotation.
 * Require zero error including the signs of all copied components. */
function checkOrigin(frame: IAutoMovieRigidTransform, height: number): void {
  assert.ok(Object.is(frame.position.x, 0));
  assert.ok(Object.is(frame.position.y, height));
  assert.ok(Object.is(frame.position.z, 0));
  assert.ok(Object.is(frame.rotation.x, 0));
  assert.ok(Object.is(frame.rotation.y, 0));
  assert.ok(Object.is(frame.rotation.z, 0));
  assert.ok(Object.is(frame.rotation.w, 1));
}

function at(y: number): IAutoMovieTransform {
  return {
    translation: { x: 0, y, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

/** A moving platform with a freely rotating mast and a dependent tip. */
function platform(reads: string[]): IMotionPoseProjection {
  function frame(time: number): IAutoMovieRigidTransform {
    return {
      position: { x: time, y: 0, z: time * time },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  }
  const plan: IAutoMovieMotionEntityPlan = {
    start: -1, end: 5000, cycles: [], instants: [],
    entity: {
      id: "platform", profile: null, bodies: [], slots: [], effectors: [],
      rig: { id: "rig", bones: [
        { bone: "mast", parent: null, rest: at(0), joint: {
          type: "spherical", limit: { type: "free" },
          axes: {
            flexion: { x: 1, y: 0, z: 0 },
            abduction: { x: 0, y: 0, z: 1 },
            twist: { x: 0, y: 1, z: 0 },
          },
        } },
        { bone: "tip", parent: "mast", rest: at(2), joint: { type: "fixed" } },
      ] },
      sites: [
        { id: "mast", link: "mast", affordance: { id: "mast", kind: "handle", frame: at(1), extent: null } },
        { id: "flag", link: "tip", affordance: { id: "flag", kind: "handle", frame: at(1), extent: null } },
      ],
    },
    root(time: number): IAutoMovieRigidTransform {
      reads.push("root");
      return frame(time);
    },
    pose(time: number): IAutoMovieMotionPose {
      reads.push("full");
      return { root: frame(time), links: {}, travels: {} };
    },
    rate(): null {
      reads.push("rate");
      return null;
    },
  };
  return {
    plan, omitted: [],
    pose(time: number): IAutoMovieMotionPose {
      reads.push("partial");
      return { root: frame(time), links: {}, travels: {} };
    },
  };
}

type Run = Pick<IMotionRun, "demand" | "entities">;

test("central differences share exact frames with other consumers, separating names, roles and ownership", (): void => {
  const reads: string[] = [];
  const projection: IMotionPoseProjection = platform(reads);
  const run: Run = {};
  assert.equal(bindMotionEntity(run, { ...projection.plan }, projection), undefined);
  assert.equal(bindMotionEntity(run, projection.plan, undefined), undefined);
  assert.deepEqual(Object.keys(run), []);
  const source: IMotionEntityDemand = bindMotionEntity(run, projection.plan, projection)!;
  const reader: IAutoMovieMotionEntityReader = source.reader();
  const playback: Read = reader.site("mast");
  const scope: IAutoMovieMotionEntityReader.IScope = {
    actor: reader.entity, reader: (): IAutoMovieMotionEntityReader => reader,
  };
  const target: IAutoMovieMotionFrameTarget.IEntity = { type: "site", site: "mast", entity: reader.entity };
  const sample: (time: number) => IAutoMovieMotionFrameSample =
    AutoMovieCoreMotionFrame.prepareSample(scope, target)(target);
  for (let i: number = 0; i < 2; ++i) {
    const value: IAutoMovieMotionFrameSample = sample(0);
    checkOrigin(value.transform, 1);
    assert.ok(vclose(value.velocity, { x: 1, y: 0, z: 0 }, 0));
    assert.ok(vclose(value.acceleration, { x: 0, y: 0, z: 2 }, 0));
    assert.ok(vclose(value.angularVelocity, { x: 0, y: 0, z: 0 }, 0));
    const borrowed: IAutoMovieRigidTransform = playback(0);
    borrowed.position.x = 22;
    borrowed.rotation.w = -1;
    checkOrigin(reader.site("mast")(0), 1);
  }
  assert.deepEqual(reads, ["partial", "partial", "partial"]);
  const other: IMotionEntityDemand = bindMotionEntity(run, projection.plan, projection)!;
  const frame: IAutoMovieRigidTransform = other.root(0);
  frame.position.y = 99;
  frame.rotation.w = -1;
  checkOrigin(source.root(0), 0);
  assert.equal(reads.length, 3);
  checkOrigin(reader.link("mast")(0), 0);
  checkOrigin(reader.site("flag")(0), 3);
  checkOrigin(reader.site("flag")(0), 3);
  assert.equal(reader.rate({ type: "root" })(0), null);
  assert.equal(reader.rate({ type: "root" })(0), null);
  assert.deepEqual(reads.splice(3), ["partial", "partial", "rate", "rate"]);
  run.demand?.close();
  reads.length = 0;
  const first: IAutoMovieRigidTransform = playback(0);
  checkOrigin(first, 1);
  first.position.y = 22;
  checkOrigin(playback(0), 1);
  assert.deepEqual(reads, ["partial", "partial"]);
});

test("a descendant of an omitted joint must request the complete pose", (): void => {
  const reads: string[] = [];
  const source: IMotionPoseProjection = platform(reads);
  const run: Run = {};
  const reader: IAutoMovieMotionEntityReader = bindMotionEntity(
    run, source.plan, { ...source, omitted: [["mast"]] },
  )!.reader();
  checkOrigin(reader.site("flag")(0), 3);
  checkOrigin(reader.link("tip")(0), 2);
  assert.throws((): Read => reader.site("missing"), RangeError);
  assert.deepEqual(reads, ["full", "full"]);
  run.demand?.close();
});

test("mixed stages admit one rig and a full pose also supplies the root", (): void => {
  const reads: string[] = [];
  const source: IMotionPoseProjection = platform(reads);
  const { entity }: IAutoMovieMotionEntityPlan = source.plan;
  let admissions: number = 0;
  source.plan.entity = {
    ...entity,
    get slots(): typeof entity.slots {
      ++admissions;
      return entity.slots;
    },
  };
  const run: Run = {};
  const binding: IMotionEntityDemand = bindMotionEntity(run, source.plan, {
    ...source, omitted: [["tip"]],
  })!;
  assert.equal(admissions, 0);
  const reader: IAutoMovieMotionEntityReader = binding.reader();
  const mast: Read = reader.link("mast");
  const flag: Read = reader.site("flag");
  const middle: Read = reader.segment("mast", 0.5, undefined);
  checkOrigin(flag(0), 3);
  checkOrigin(binding.root(0), 0);
  checkOrigin(mast(0), 0);
  // The axis from the mast origin to the tip is two metres high.
  checkOrigin(middle(0), 1);
  for (const t of [2, -1, 2, 0, -1]) {
    assert.ok(vclose(flag(t).position, { x: t, y: 3, z: t * t }, 0));
    const root: IAutoMovieRigidTransform = reader.root(t);
    assert.ok(vclose(root.position, { x: t, y: 0, z: t * t }, 0));
    root.position.y = 12;
  }
  assert.deepEqual(reads, ["full", "partial", "full", "full", "full"]);
  assert.equal(admissions, 1);
  run.demand?.close();
  reads.length = 0;
  checkOrigin(flag(0), 3);
  checkOrigin(reader.root(0), 0);
  assert.deepEqual(reads, ["full", "root"]);
  assert.equal(admissions, 1);
});

test("a projected frame may reenter a complete segment and fail before retry", (): void => {
  const reads: string[] = [];
  const source: IMotionPoseProjection = platform(reads);
  const run: Run = {};
  const failure: Error = new Error("interrupted projection");
  let interrupted: boolean = true;
  const reader: IAutoMovieMotionEntityReader = bindMotionEntity(run, source.plan, {
    ...source,
    pose(time: number): IAutoMovieMotionPose {
      checkOrigin(middle(time), 1);
      if (interrupted) throw failure;
      return source.pose(time);
    },
  })!.reader();
  const middle: Read = reader.segment("mast", 0.5, undefined);
  const mast: Read = reader.link("mast");
  assert.throws((): IAutoMovieRigidTransform => mast(0), (error: unknown): boolean => error === failure);
  interrupted = false;
  checkOrigin(middle(0), 1);
  checkOrigin(mast(0), 0);
  assert.deepEqual(reads, ["full", "full", "full", "partial"]);
  run.demand?.close();
});

test("a borrowed trajectory buffer can change between equal root requests", (): void => {
  const source: IMotionPoseProjection = platform([]);
  const buffer: IAutoMovieRigidTransform = source.plan.root!(0);
  source.plan.root = (time: number): IAutoMovieRigidTransform => {
    buffer.position.x = time;
    buffer.rotation.w = Math.cos(time);
    buffer.rotation.y = Math.sin(time);
    return buffer;
  };
  const run: Run = {};
  const root: Read = bindMotionEntity(run, source.plan, source)!.root;
  root(0);
  root(1);
  checkOrigin(root(0), 0);
  run.demand?.close();
});

test("exact times survive window changes and a failed admission releases its borrowed reader", (): void => {
  const reads: string[] = [];
  const source: IMotionPoseProjection = platform(reads);
  const run: Run = {};
  let escaped: Read = (): never => assert.fail("missing reader");
  const failure: Error = new Error("trial failed");
  assert.throws((): never => {
    try {
      escaped = bindMotionEntity(run, source.plan, source)!.root;
      for (let t: number = 0; t < 4096; ++t) assert.equal(escaped(t).position.x, t);
      assert.equal(escaped(0).position.x, 0);
      assert.equal(escaped(-0).position.x, -0);
      assert.equal(escaped(Number.MIN_VALUE).position.x, Number.MIN_VALUE);
      assert.equal(escaped(0).position.x, 0);
      assert.equal(reads.length, 4099);
      throw failure;
    } finally {
      run.demand?.close();
    }
  }, (error: unknown): boolean => error === failure);
  reads.length = 0;
  escaped(0);
  escaped(0);
  assert.deepEqual(reads, ["root", "root"]);
});
