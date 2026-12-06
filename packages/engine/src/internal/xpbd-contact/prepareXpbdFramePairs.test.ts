import type { IAutoMoviePhysicalShapeBounds, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { IXpbdFrameBody } from "./IXpbdFrameBody";
import type { IXpbdFrameCollider } from "./IXpbdFrameCollider";
import { prepareXpbdFramePairs } from "./prepareXpbdFramePairs";
import { readXpbdContactCandidates } from "./readXpbdContactCandidates";

type Bounds = IAutoMoviePhysicalShapeBounds.IResult;

/** 1/16 of a 1/60 s frame. */
const H: number = 1 / 960;

/** A frame collider that reads its own bounds. */
interface IBounded extends IXpbdFrameCollider {
  bounds(): Bounds;
}

/** Each collider's bounds read once, by creation index, as a substep reads them. */
function boxesOf(colliders: readonly IBounded[]): Bounds[] {
  return colliders.map((collider: IBounded): Bounds => collider.bounds());
}

/** A body moving at constant velocity whose reads of velocity are counted. */
class Body implements IXpbdFrameBody {
  public static reads: number = 0;
  public center: IAutoMovieVector3;
  public constructor(
    center: IAutoMovieVector3,
    private readonly v: IAutoMovieVector3,
    public dynamic: boolean,
  ) {
    this.center = center;
  }
  public get velocity(): IAutoMovieVector3 {
    ++Body.reads;
    return this.v;
  }
  public readonly angularVelocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  public advance(seconds: number): void {
    this.center = { x: this.center.x + this.v.x * seconds, y: this.center.y + this.v.y * seconds, z: this.center.z + this.v.z * seconds };
  }
}

/** A ball about its body's centre whose bounds' corner reads are counted. */
class Ball implements IBounded {
  public static reads: number = 0;
  public constructor(
    public readonly body: Body,
    private readonly radius: number,
  ) {}
  public bounds(): Bounds {
    const { x, y, z } = this.body.center;
    const r: number = this.radius;
    const min = { x: x - r, y: y - r, z: z - r };
    const max = { x: x + r, y: y + r, z: z + r };
    return {
      get min() {
        ++Ball.reads;
        return min;
      },
      get max() {
        ++Ball.reads;
        return max;
      },
    };
  }
}

/**
 * Forty balls of 0.1 m on a 0.15 m lattice row drifting at up to 1 m/s, every
 * fifth inactive; two balls share the first body.
 */
function scene(): { bodies: Body[]; colliders: Ball[] } {
  const bodies: Body[] = Array.from(
    { length: 40 },
    (_, k) => new Body({ x: 0.15 * k, y: 0.02 * (k % 3), z: 0 }, { x: ((k * 7) % 11) / 10 - 0.5, y: ((k * 3) % 5) / 10 - 0.2, z: 0 }, k % 5 !== 2),
  );
  const colliders: Ball[] = bodies.map((body) => new Ball(body, 0.1));
  colliders.push(new Ball(bodies[0]!, 0.05));
  return { bodies, colliders };
}

describe("prepareXpbdFramePairs", () => {
  it("returns the per-substep sweep's pairs, in order, through wakes, a fast escape and a new collider", () => {
    const { bodies, colliders } = scene();
    const read = prepareXpbdFramePairs(16 * H);
    let nonempty: number = 0;
    for (let substep: number = 0; substep < 64; ++substep) {
      // A body wakes and another sleeps mid-horizon; one darts off at 30 m/s; one ball joins late.
      if (substep === 5) bodies[2]!.dynamic = true;
      if (substep === 9) bodies[3]!.dynamic = false;
      if (substep === 20) bodies[10]!.center = { x: bodies[10]!.center.x + 30 * H, y: 0, z: 0 };
      if (substep === 33) colliders.push(new Ball(bodies[7]!, 0.2));
      const boxes: Bounds[] = boxesOf(colliders);
      const pairs: number[] = read(colliders, boxes);
      assert.deepEqual(pairs, readXpbdContactCandidates(colliders, boxes), `substep ${substep}`);
      if (pairs.length > 0) ++nonempty;
      for (const body of bodies) if (body.dynamic) body.advance(H);
    }
    assert.ok(nonempty > 32);
  });

  it("collects once per contained horizon and reads no response class while every collider stays inside its fat bounds", () => {
    // 256 balls 0.3 m apart: even widened by 2 × 1 m/s × 1/60 s no two meet.
    const bodies: Body[] = Array.from({ length: 256 }, (_, k) => new Body({ x: 0.3 * (k % 16), y: 0, z: 0.3 * Math.floor(k / 16) }, { x: ((k * 7) % 11) / 10 - 0.5, y: 0, z: 0 }, true));
    let classes: number = 0;
    const colliders: IBounded[] = bodies.map((body) => {
      const ball: Ball = new Ball(body, 0.1);
      // A collection reads each velocity once; count every response-class read.
      const counted = new Proxy(body, { get: (target, key, receiver) => (key === "dynamic" && ++classes, Reflect.get(target, key, receiver)) });
      return { body: counted, bounds: () => ball.bounds() };
    });
    const n: number = colliders.length;
    const read = prepareXpbdFramePairs(16 * H);
    Body.reads = 0;
    for (let substep: number = 0; substep < 16; ++substep) {
      const boxes: Bounds[] = boxesOf(colliders);
      Ball.reads = 0;
      classes = 0;
      assert.deepEqual(read(colliders, boxes), []);
      // Containment reads each corner pair once and no response class.
      assert.deepEqual([Ball.reads, classes], [2 * n, 0]);
      assert.deepEqual(readXpbdContactCandidates(colliders, boxes), []);
      for (const body of bodies) body.advance(H);
    }
    assert.equal(Body.reads, n);
  });

  it("widens and queries only an escaped collider, keeping the others' pairs", () => {
    // A row of 64 resting balls 0.15 m apart: neighbours overlap, nothing moves.
    const bodies: Body[] = Array.from({ length: 64 }, (_, k) => new Body({ x: 0.15 * k, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, true));
    const colliders: Ball[] = bodies.map((body) => new Ball(body, 0.1));
    const read = prepareXpbdFramePairs(16 * H);
    Body.reads = 0;
    const first: Bounds[] = boxesOf(colliders);
    assert.deepEqual(read(colliders, first), readXpbdContactCandidates(colliders, first));
    assert.equal(Body.reads, 64);
    // One ball is carried 30 m/s for a substep onto the far end of the row.
    Body.reads = 0;
    bodies[5]!.center = { x: 0.15 * 63 + 0.1, y: 0, z: 0 };
    const boxes: Bounds[] = boxesOf(colliders);
    const pairs: number[] = read(colliders, boxes);
    assert.deepEqual(pairs, readXpbdContactCandidates(colliders, boxes));
    assert.ok(pairs.includes(5 * 64 + 63) && !pairs.includes(4 * 64 + 5));
    assert.equal(Body.reads, 1);
  });
});
