import type {
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineMotionFrame as Frame } from "../index";

const radius = 3;
const rate = 0.8;
const zero = { x: 0, y: 0, z: 0 };
const identity = { ...zero, w: 1 };
const root = { type: "root", entity: "cart" } as const;

describe("AutoMovieEngineMotionFrame.prepareSample", () => {
  test("keeps a world frame stationary", () => {
    const transform: IAutoMovieRigidTransform = {
      position: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: Math.sin(Math.PI / 12), z: 0, w: Math.cos(Math.PI / 12) },
    };
    const target = { type: "world", transform } as const;
    const still = Frame.prepareSample(scope(false), target)(target)(4);
    assert.deepEqual(still.transform.position, transform.position);
    assert.ok(qclose(still.transform.rotation, transform.rotation));
    assert.deepEqual(still.velocity, zero);
    assert.deepEqual(still.angularVelocity, zero);
    assert.deepEqual(still.acceleration, zero);
  });

  test("estimates circular root rates within the central-difference error bound", () => {
    const read = Frame.prepareSample(scope(false), root)(root);
    const tolerance = radius * rate ** 3 * Frame.STEP ** 2;
    for (const t of [0, 0.4, 1.7]) {
      const sample = read(t);
      const expected = circle(t);
      assert.ok(vclose(sample.velocity, expected.velocity, tolerance));
      assert.ok(vclose(sample.acceleration, expected.acceleration, tolerance * rate));
      assert.ok(vclose(sample.angularVelocity, expected.angularVelocity, tolerance));
    }
  });

  test("includes the offset's tangential velocity in the local axes and supports rewinds", () => {
    const distance = 0.5;
    const target: IAutoMovieMotionFrameTarget.IEntity = {
      type: "offset",
      of: root,
      transform: { position: { x: distance, y: 0, z: 0 }, rotation: identity },
    };
    const read = Frame.prepareSample(scope(false), target)(target);
    const t = 0.9;
    const sample = read(t);
    const expected = circle(t, radius + distance);
    assert.ok(vclose(sample.transform.position, expected.transform.position));
    assert.ok(
      vclose(sample.velocity, expected.velocity, (radius + distance) * rate ** 3 * Frame.STEP ** 2),
    );
    const times = [0.1, 0.2, 0.3, 0.4, 0.5];
    const sequential = times.map(read);
    for (const i of [3, 0, 4, 4, 1, 2, 0]) {
      const a = read(times[i]!);
      const b = sequential[i]!;
      assert.ok(vclose(a.transform.position, b.transform.position, 1e-12));
      assert.ok(qclose(a.transform.rotation, b.transform.rotation));
      assert.ok(vclose(a.velocity, b.velocity, 1e-12));
      assert.ok(vclose(a.angularVelocity, b.angularVelocity, 1e-12));
      assert.ok(vclose(a.acceleration, b.acceleration, 1e-12));
    }
  });

  test("retains analytic rates for a world offset of the scope's actor", () => {
    const target = {
      type: "offset",
      of: { type: "root" },
      axes: "world",
      transform: { position: { x: 0, y: 1, z: 0 }, rotation: identity },
    } as const;
    const t = 0.9;
    const sample = Frame.prepareSample(scope(true), target)(target)(t);
    const expected = circle(t);
    assert.deepEqual(sample.velocity, expected.velocity);
    assert.deepEqual(sample.angularVelocity, expected.angularVelocity);
    assert.deepEqual(sample.acceleration, expected.acceleration);
    assert.ok(vclose(sample.transform.position, { ...expected.transform.position, y: 1 }));
    assert.ok(qclose(sample.transform.rotation, expected.transform.rotation));
  });
});

describe("AutoMovieEngineMotionFrame.prepareTransform", () => {
  test("uses the reader's link, site, and segment members for their respective targets", () => {
    for (const [target, height] of [
      [{ type: "link", link: "axle" }, 0.35],
      [{ type: "site", entity: "cart", site: "handle" }, 1.1],
      [{ type: "segment", link: "axle", share: 0.5 }, 0.175],
    ] as const) {
      const transform = Frame.prepareTransform(scope(true), target)(target)(0.9);
      assert.ok(nclose(transform.position.y, height));
    }
  });
});

function circle(t: number, r: number = radius): IAutoMovieMotionFrameSample {
  const angle = rate * t;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    transform: {
      position: { x: r * cos, y: 0, z: r * sin },
      rotation: { x: 0, y: -Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) },
    },
    velocity: { x: -r * rate * sin, y: 0, z: r * rate * cos },
    angularVelocity: { x: 0, y: -rate, z: 0 },
    acceleration: { x: -r * rate ** 2 * cos, y: 0, z: -r * rate ** 2 * sin },
  };
}

function scope(analytic: boolean): IAutoMovieMotionEntityReader.IScope {
  const raised = (t: number, height: number): IAutoMovieRigidTransform => {
    const frame = circle(t).transform;
    return { position: { ...frame.position, y: height }, rotation: frame.rotation };
  };
  const reader: IAutoMovieMotionEntityReader = {
    entity: "cart",
    root: (t) => circle(t).transform,
    link: () => (t) => raised(t, 0.35),
    site: () => (t) => raised(t, 1.1),
    segment: (_link, share) => (t) => raised(t, 0.35 * share),
    rate: (target) => (t) => analytic && target.type === "root" ? circle(t) : null,
    cycle: () => undefined,
    instant: () => undefined,
    claims: () => [],
    restsThrough: () => false,
  };
  return {
    actor: "cart",
    reader: (entity) => {
      assert.equal(entity, "cart");
      return reader;
    },
  };
}
