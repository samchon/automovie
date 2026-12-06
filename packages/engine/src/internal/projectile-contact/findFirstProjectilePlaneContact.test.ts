import type { IAutoMovieProjectile, IAutoMovieProjectileFirstContact, IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";
import type { AutoMovieEnginePhysicalProjectile } from "../../physics/AutoMovieEnginePhysicalProjectile";
import { ballisticPrepareFlight } from "../motion-ballistic/ballisticPrepareFlight";
import { createProjectilePlaneCollider } from "./createProjectilePlaneCollider";
import { findFirstProjectilePlaneContact } from "./findFirstProjectilePlaneContact";

type Options = AutoMovieEnginePhysicalProjectile.IPlaneContactOptions;

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const EPS: number = 1e-12;

/** A placed leg over film seconds [3, 4] whose own clock runs [0, 2]. */
function leg(projectile: IAutoMovieProjectile, radius: number = 0): AutoMovieEngineMotionBallistic.IFlightLeg {
  const prepared = ballisticPrepareFlight({ projectile, radius, scope: { start: 3, end: 4 }, placement: { offset: 5, scale: 2 } });
  if (!prepared.success) throw new Error(prepared.fix);
  return prepared.value;
}

describe("findFirstProjectilePlaneContact", () => {
  // An unnormalised normal is stored as its unit.
  const floor: IAutoMovieProjectileFirstContact.ICollider = createProjectilePlaneCollider("floor", ZERO, { x: 0, y: 2, z: 0 });
  const equal: IAutoMovieProjectileFirstContact.ICollider = createProjectilePlaneCollider("equal", ZERO, { x: 0, y: 1, z: 0 });
  const window: Options = { window: { start: 0, end: 2 } };
  // Height 2t - t², touching at launch and back at 2 s.
  const outgoing = leg({ origin: ZERO, velocity: { x: 0, y: 2, z: 0 }, gravity: { x: 0, y: -2, z: 0 } });
  const departing: Options = { ...window, departing: 0 };

  it("enters a placed sphere after a 1.2 m fall with its incoming speed, the first of two equal planes and an ordered bracket", () => {
    const g: number = 9.80665;
    const drop = findFirstProjectilePlaneContact(
      leg({ origin: { x: 0.3, y: 1.25, z: -0.2 }, velocity: ZERO, gravity: { x: 0, y: -g, z: 0 } }, 0.05),
      [floor, equal],
      window,
    );
    const expected: number = Math.sqrt(2.4 / g);
    assert.ok(drop.success && drop.value !== null && drop.value.type === "entry");
    const entry = drop.value;
    assert.deepEqual([entry.collider, entry.id, entry.bracket.end], [0, "floor", entry.time]);
    assert.ok(nclose(entry.time, 0.4947038, 1e-7) && nclose(entry.bracket.start, expected, EPS) && entry.bracket.start <= entry.time);
    assert.ok(vclose(entry.witness.point, { x: 0.3, y: 0, z: -0.2 }, EPS) && vclose(entry.before.velocity, { x: 0, y: -g * expected, z: 0 }, EPS));
  });

  it("keeps the exact double root of (t - 1)² as an isolated tangent and refuses (3t - 1)², whose tangent is not representable", () => {
    const grazed = findFirstProjectilePlaneContact(leg({ origin: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: -2, z: 0 }, gravity: { x: 0, y: 2, z: 0 } }), [floor], window);
    assert.ok(grazed.success && grazed.value?.type === "tangent");
    assert.deepEqual([grazed.value.time, grazed.value.bracket.start, grazed.value.bracket.end], [1, 1, 1]);
    assert.ok(vclose(grazed.value.before.velocity, ZERO, EPS));
    const unresolved = findFirstProjectilePlaneContact(leg({ origin: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: -6, z: 0 }, gravity: { x: 0, y: 18, z: 0 } }), [floor], window);
    assert.ok(!unresolved.success && unresolved.type === "resolution");
  });

  it("touches a launch by default and re-enters at 2 s only once its first episode departs and the end is owned", () => {
    const atLaunch = findFirstProjectilePlaneContact(outgoing, [floor], window);
    assert.ok(atLaunch.success && atLaunch.value?.type === "touch" && atLaunch.value.time === 0);
    const open = findFirstProjectilePlaneContact(outgoing, [floor], departing);
    assert.ok(open.success && open.value === null);
    // An unbounded window clips to the leg's end, which it then does not own.
    const clipped = findFirstProjectilePlaneContact(outgoing, [floor], { window: { start: 0, end: Infinity }, departing: 0, includeEnd: true });
    assert.ok(clipped.success && clipped.value === null);
    const closed = findFirstProjectilePlaneContact(outgoing, [floor], { ...departing, includeEnd: true });
    assert.ok(closed.success && closed.value?.type === "entry" && closed.value.time === 2);
    assert.ok(vclose(closed.value.before.velocity, { x: 0, y: -2, z: 0 }, EPS));
    const instant = findFirstProjectilePlaneContact(outgoing, [floor], { window: { start: 2, end: 2 }, includeEnd: true });
    assert.ok(instant.success && instant.value?.type === "touch" && instant.value.time === 2);
  });

  it("tells a window past the leg, an initial overlap and an overlap that cannot depart apart", () => {
    const outside = findFirstProjectilePlaneContact(outgoing, [floor], { window: { start: 3, end: 4 } });
    assert.ok(!outside.success && outside.type === "span");
    const penetration = createProjectilePlaneCollider("penetration", { x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 0 });
    const overlapped = findFirstProjectilePlaneContact(outgoing, [penetration], window);
    assert.ok(overlapped.success && overlapped.value?.type === "overlap");
    const cannot = findFirstProjectilePlaneContact(outgoing, [penetration], departing);
    assert.ok(!cannot.success && cannot.type === "departure");
  });

  it("refuses two planes met within one binary64 bracket unless an earlier hit settles the order first", () => {
    const linear = leg({ origin: { x: 3, y: 0, z: 0 }, velocity: { x: -3, y: 0, z: 0 }, gravity: ZERO });
    const wall: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    const farther = createProjectilePlaneCollider("farther", { x: -(2 ** -53), y: 0, z: 0 }, wall);
    const closer = createProjectilePlaneCollider("closer", { x: -(2 ** -54), y: 0, z: 0 }, wall);
    const ambiguous = findFirstProjectilePlaneContact(linear, [farther, closer], window);
    assert.ok(!ambiguous.success && ambiguous.type === "resolution");
    const earlier = findFirstProjectilePlaneContact(linear, [farther, closer, equal], window);
    assert.ok(earlier.success && earlier.value?.time === 0 && earlier.value.id === "equal");
  });
});
