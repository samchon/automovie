import { vclose } from "@automovie/config";
import { AutoMovieCoreMotionFrame } from "@automovie/core";
import type {
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { withDraftLeader } from "./withDraftLeader";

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

function leader(reads: string[]): IAutoMovieMotionEntityReader {
  function frame(name: string): Read {
    return (time: number): IAutoMovieRigidTransform => {
      reads.push(name);
      return {
        position: { x: time, y: name === "hitch" ? 1 : 0, z: time * time },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };
    };
  }
  return {
    entity: "leader", root: frame("root"), link: frame, segment: frame, site: frame,
    rate: (): (() => null) => (): null => {
      reads.push("rate");
      return null;
    },
    cycle: (): undefined => undefined,
    instant: (): undefined => undefined,
    claims: (): [] => [],
    restsThrough: (): boolean => false,
  };
}

test("a hitch shares central samples with knot checks, keeping the root and rates independent", (): void => {
  const reads: string[] = [];
  const playback: Read = withDraftLeader((): IAutoMovieMotionEntityReader => leader(reads), "hitch", (reader: IAutoMovieMotionEntityReader): Read => {
    const hitch: Read = reader.site("hitch");
    const scope: IAutoMovieMotionEntityReader.IScope = {
      actor: reader.entity, reader: (): IAutoMovieMotionEntityReader => reader,
    };
    const target: IAutoMovieMotionFrameTarget.IEntity = { type: "site", site: "hitch", entity: reader.entity };
    const sample: (time: number) => IAutoMovieMotionFrameSample =
      AutoMovieCoreMotionFrame.prepareSample(scope, target)(target);
    // The central difference is exact on the quadratic path at zero.
    for (let i: number = 0; i < 2; ++i) {
      const at: IAutoMovieMotionFrameSample = sample(0);
      checkOrigin(at.transform, 1);
      assert.ok(vclose(at.velocity, { x: 1, y: 0, z: 0 }, 0));
      assert.ok(vclose(at.acceleration, { x: 0, y: 0, z: 2 }, 0));
      assert.ok(vclose(at.angularVelocity, { x: 0, y: 0, z: 0 }, 0));
      at.transform.position.x = 22;
      at.transform.rotation.w = -1;
      checkOrigin(hitch(0), 1);
    }
    assert.equal(reader.root(0).position.y, 0);
    assert.equal(reader.root(0).position.y, 0);
    assert.equal(reader.site("other")(0).position.y, 0);
    assert.deepEqual(reads, ["rate", "hitch", "hitch", "hitch", "rate", "root", "other"]);
    return hitch;
  });
  reads.length = 0;
  const first: IAutoMovieRigidTransform = playback(0);
  checkOrigin(first, 1);
  first.position.y = 22;
  checkOrigin(playback(0), 1);
  assert.deepEqual(reads, ["hitch", "hitch"]);
});

test("a borrowed trajectory buffer can change between equal root requests", (): void => {
  const source: IAutoMovieMotionEntityReader = leader([]);
  const buffer: IAutoMovieRigidTransform = source.root(0);
  function root(time: number): IAutoMovieRigidTransform {
    buffer.position.x = time;
    buffer.rotation.w = Math.cos(time);
    buffer.rotation.y = Math.sin(time);
    return buffer;
  }
  withDraftLeader((): IAutoMovieMotionEntityReader => ({ ...source, root }), "hitch", (reader: IAutoMovieMotionEntityReader): void => {
    reader.root(0);
    reader.root(1);
    checkOrigin(reader.root(0), 0);
  });
});

test("exact times survive window changes and a failed admission releases its borrowed reader", (): void => {
  const reads: string[] = [];
  const source: IAutoMovieMotionEntityReader = leader(reads);
  let escaped: Read = (): never => assert.fail("missing tow reader");
  const failure: Error = new Error("trial failed");
  assert.throws((): never => withDraftLeader((): IAutoMovieMotionEntityReader => source, "hitch", (reader: IAutoMovieMotionEntityReader): never => {
    escaped = reader.root;
    for (let t: number = 0; t < 4096; ++t) assert.equal(escaped(t).position.x, t);
    assert.equal(escaped(0).position.x, 0);
    assert.equal(escaped(-0).position.x, -0);
    assert.equal(escaped(Number.MIN_VALUE).position.x, Number.MIN_VALUE);
    assert.equal(escaped(0).position.x, 0);
    assert.equal(reads.length, 4099);
    throw failure;
  }), (error: unknown): boolean => error === failure);
  reads.length = 0;
  escaped(0);
  escaped(0);
  assert.deepEqual(reads, ["root", "root"]);
});
