import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type {
  IAutoMovieHit,
  IAutoMoviePhysicalShape,
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileFirstContactContinuousPose,
  IAutoMovieProjectileFirstContactShapePose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ProjectileMovingPartFixture } from "../test/engine/ProjectileMovingPartFixture";
import { prepareBallisticProjectileKinematics } from "../projectile-flight/prepareBallisticProjectileKinematics";
import { prepareProjectileContinue } from "../projectile-flight/prepareProjectileContinue";
import { createProjectilePlaneCollider } from "./createProjectilePlaneCollider";
import { createProjectileShapeCollider } from "./createProjectileShapeCollider";
import { findFirstProjectileContact } from "./findFirstProjectileContact";
import { findFirstProjectileContactFlight } from "./findFirstProjectileContactFlight";

type Collider = IAutoMovieProjectileFirstContact.ICollider;

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

/** The contact clock's accuracy, seconds. */
const CONTACT_TIME: number = 1e-5;

/** The moving-shape query's convergence, seconds, metres and unit components. */
const NATIVE: number = 1e-7;

describe("findFirstProjectileContactFlight mixed plane horizon", () => {
  const floor: Collider = createProjectilePlaneCollider("floor", ZERO, UP);
  // y = 1 - t². The rotation about Y leaves both endpoints at the same height.
  const drop: IAutoMovieProjectile = {
    origin: UP,
    velocity: ZERO,
    gravity: { x: 0, y: -2, z: 0 },
    attitude: { kind: "spin", axis: UP, rate: 90 },
  };
  const options: IAutoMovieProjectileFirstContact.IOptions = {
    radius: 0,
    thickness: 0.00225,
    tail: { x: 0.25, y: 0, z: 0 },
  };

  it("bounds opaque reads by the first floor crossing even with a rotating tail", () => {
    let reads: number = 0;
    const distant: Collider = {
      id: "distant",
      nearest: (): IAutoMovieProjectileFirstContact.INearest => {
        ++reads;
        return { distance: 10, normal: UP, point: ZERO };
      },
    };
    const { hit }: ReturnType<typeof findFirstProjectileContactFlight> = findFirstProjectileContactFlight(
      drop, [distant, floor], { start: 0, end: 21.53 }, options,
    );
    assert.ok(hit?.collider === "floor" && nclose(hit.time, 1, CONTACT_TIME));
    // One second at < 2.4 m/s covers at most 1067 grid intervals, plus
    // the opening read and at most 22 bisections to the 1 ns resolution.
    assert.ok(reads <= 1090, `${reads} opaque reads`);
  });

  it("keeps an earlier moving contact and a tail reaching the floor first", () => {
    const rising: Collider = {
      id: "rising",
      nearest: (a: IAutoMovieVector3, _b: IAutoMovieVector3, t: number): IAutoMovieProjectileFirstContact.INearest => ({
        distance: a.y - 1.5 * t,
        normal: UP,
        point: { x: 0, y: 1.5 * t, z: 0 },
      }),
    };
    const span: IAutoMovieProjectileFirstContact.ISpan = { start: 0, end: 21.53 };
    const { hit }: ReturnType<typeof findFirstProjectileContactFlight> = findFirstProjectileContactFlight(drop, [floor, rising], span, options);
    assert.ok(hit?.collider === "rising" && nclose(hit.time, 0.5, CONTACT_TIME));
    const low: ReturnType<typeof findFirstProjectileContactFlight> = findFirstProjectileContactFlight(drop, [floor, rising], span, {
      ...options, tail: { x: 0, y: -0.9375, z: 0 },
    });
    assert.ok(low.hit?.collider === "floor" && nclose(low.hit.time, 0.25, CONTACT_TIME));
  });
});

describe("findFirstProjectileContact resolved plane departure", () => {
  const ground: Collider = createProjectilePlaneCollider("ground", ZERO, UP);
  const outgoing: IAutoMovieProjectile = { origin: ZERO, velocity: UP, gravity: ZERO };
  const options: IAutoMovieProjectileFirstContact.IOptions = { radius: 0, thickness: Number.MAX_VALUE, departing: ground.id };
  const raw: IAutoMovieProjectileFirstContact.IOptions = { radius: 0, thickness: Number.MAX_VALUE };
  const span = { start: 0, end: 2 };
  // y = t - t², back on the ground at 2v/g = 1 s.
  const returning: IAutoMovieProjectile = { ...outgoing, gravity: { x: 0, y: -2, z: 0 } };

  it("departs only a resolved plane the flight leaves or accelerates from, and keeps every other initial touch", () => {
    assert.equal(findFirstProjectileContact(outgoing, [ground], span, raw)?.time, 0);
    assert.equal(findFirstProjectileContact(outgoing, [ground], span, options), null);
    assert.equal(findFirstProjectileContact({ ...outgoing, velocity: ZERO, gravity: UP }, [ground], span, options), null);
    for (const speed of [0, -1]) assert.equal(findFirstProjectileContact({ ...outgoing, velocity: { x: 0, y: speed, z: 0 } }, [ground], span, options)?.time, 0, `${speed}`);
    const penetrating: IAutoMovieProjectile = { ...outgoing, origin: { x: 0, y: -0.1, z: 0 } };
    assert.equal(findFirstProjectileContact(penetrating, [ground], span, raw)?.time, 0);
    assert.equal(findFirstProjectileContact(penetrating, [ground], span, { ...options, departing: "other" })?.time, 0);
    // A tail departs only with the fixed attitude whose extent it is.
    const tail: IAutoMovieVector3 = { x: 0, y: 0, z: -0.5 };
    assert.equal(findFirstProjectileContact({ ...outgoing, attitude: { kind: "fixed" } }, [ground], span, { ...options, tail }), null);
    assert.equal(findFirstProjectileContact({ ...outgoing, attitude: { kind: "spin", axis: UP, rate: 30 } }, [ground], span, { ...options, tail })?.time, 0);
  });

  it("meets the departed plane again at 2v/g in one whole-parabola step, a sphere by its radius", () => {
    const hit: IAutoMovieHit | null = findFirstProjectileContact(returning, [ground], span, options);
    assert.ok(hit !== null && hit.collider === ground.id && nclose(hit.time, 1, CONTACT_TIME));
    const sphere = findFirstProjectileContact({ ...returning, origin: { x: 0, y: 0.1, z: 0 } }, [ground], span, { ...options, radius: 0.1 });
    assert.ok(sphere !== null && nclose(sphere.time, 1, CONTACT_TIME));
  });

  it("keeps another collider's initial or distance-over-speed contact in either order", () => {
    const touching: Collider = createProjectilePlaneCollider("wall", ZERO, { x: 1, y: 0, z: 0 });
    const ahead: Collider = createProjectilePlaneCollider("wall", { x: 0.25, y: 0, z: 0 }, { x: -1, y: 0, z: 0 });
    for (const colliders of [[ground, touching], [touching, ground]]) {
      const hit = findFirstProjectileContact(returning, colliders, span, options);
      assert.ok(hit?.time === 0 && hit.collider === "wall");
    }
    for (const colliders of [[ground, ahead], [ahead, ground]]) {
      const hit = findFirstProjectileContact({ ...returning, velocity: { x: 1, y: 1, z: 0 } }, colliders, span, options);
      assert.ok(hit !== null && hit.collider === "wall" && nclose(hit.time, 0.25, CONTACT_TIME));
    }
  });

  it("carries a real impact's penetrating origin into continuation, which departs and returns at 2e sqrt(2gh)/g", () => {
    const drop: IAutoMovieProjectile = { origin: { x: 0, y: 1, z: 0 }, velocity: ZERO, gravity: { x: 0, y: -1, z: 0 } };
    const first = findFirstProjectileContact(drop, [ground], { start: 0, end: 3 }, options);
    assert.ok(first !== null && nclose(first.time, Math.sqrt(2), CONTACT_TIME));
    const next = prepareProjectileContinue(drop, { kind: "bounce", restitution: 0.5, friction: 0 })(first);
    assert.ok(next.kind === "flight");
    // A drag-free projectile with no attitude moves on its ballistic state.
    const impact: number = prepareBallisticProjectileKinematics(drop).state(first.time).position.y;
    assert.ok(impact < 0 && Object.is(next.projectile.origin.y, impact));
    const again = findFirstProjectileContact(next.projectile, [ground], { start: 0, end: 3 }, options);
    assert.ok(again !== null && again.time > 0 && nclose(again.time, Math.sqrt(2), CONTACT_TIME));
  });

  it("returns a vertical quadratic-drag flight at its atan/acosh time within the 1 ms flight acceptance", () => {
    // k = 1/2 ρ C A / m = 1 against g = 2: rise atan(v/√(g/k))/√(gk), fall acosh(e^(kh))/√(gk).
    const expected: number = (Math.atan(1 / Math.sqrt(2)) + Math.acosh(Math.sqrt(1.5))) / Math.sqrt(2);
    const hit = findFirstProjectileContact({ ...returning, drag: { coefficient: 2, area: 1, mass: 1, density: 1 } }, [ground], span, options);
    assert.ok(hit !== null && hit.time > 0 && nclose(hit.time, expected, 1e-3));
  });

  it("infers no departure from an id alone: an opaque collider, or a fixed box read through an opaque pose", () => {
    const moving: Collider = {
      id: "moving",
      nearest: (a: IAutoMovieVector3, _b: IAutoMovieVector3, seconds: number) => ({ distance: a.y - 2 * seconds, point: { x: a.x, y: 2 * seconds, z: a.z }, normal: UP }),
    };
    assert.equal(findFirstProjectileContact(outgoing, [moving], span, { ...options, departing: moving.id })?.time, 0);
    // A box whose top face lies in the ground plane departs by that supporting plane when fixed.
    const block: IAutoMoviePhysicalShape = {
      id: "block",
      material: "solid",
      kind: "box",
      halfExtents: { x: 1, y: 1, z: 1 },
      transform: { position: { x: 0, y: -1, z: 0 }, rotation: IDENTITY },
    };
    const frame: IAutoMovieRigidTransform = { position: ZERO, rotation: IDENTITY };
    const resolved = { ...options, departing: "block" };
    const fixed: Collider = createProjectileShapeCollider("block", block, frame);
    assert.equal(findFirstProjectileContact(outgoing, [fixed], span, resolved), null);
    assert.equal(findFirstProjectileContact(outgoing, [createProjectileShapeCollider("block", block, () => frame)], span, resolved)?.time, 0);
    const back = findFirstProjectileContact(returning, [fixed], span, resolved);
    assert.ok(back !== null && nclose(back.time, 1, CONTACT_TIME));
  });
});

describe("findFirstProjectileContact certified moving-shape departure", () => {
  /** Tangent spheres share this radius, metres. */
  const RADIUS: number = 0.125;
  /** y = 0.25 + t - t² against a sphere rising at 0.5 m/s: gap 0.5t - t², back at 0.5 s. */
  const BALL: IAutoMovieProjectile = { origin: { x: 0, y: 0.25, z: 0 }, velocity: UP, gravity: { x: 0, y: -2, z: 0 } };
  const sphere = (position: IAutoMovieVector3): IAutoMoviePhysicalShape => ({
    id: "sphere",
    material: "fixture",
    kind: "sphere",
    radius: RADIUS,
    transform: { position, rotation: IDENTITY },
  });
  /** An offset hull whose top plane is y = 0.125 in its parent's frame. */
  const hull = (width: number = 0.125): IAutoMoviePhysicalShape => {
    const points: IAutoMovieVector3[] = [];
    for (const x of [-width, width]) for (const y of [-0.0625, 0.0625]) for (const z of [-0.125, 0.125]) points.push({ x, y, z });
    return { id: "hull", material: "fixture", kind: "hull", points, transform: { position: { x: 0, y: 0.0625, z: 0 }, rotation: IDENTITY } };
  };
  const query = (projectile: IAutoMovieProjectile, colliders: readonly Collider[], departing?: string, start: number = 0) =>
    findFirstProjectileContact(projectile, colliders, { start, end: start + 0.625 }, { radius: RADIUS, thickness: 0.125, ...(departing === undefined ? {} : { departing }) });
  const matches = (hit: IAutoMovieHit | null, id: string, time: number, point: IAutoMovieVector3, normal: IAutoMovieVector3 = UP): boolean =>
    hit !== null && hit.collider === id && nclose(hit.time, time, NATIVE) && vclose(hit.point, point, NATIVE) && hit.normal !== undefined && vclose(hit.normal, normal, NATIVE);
  const base: IAutoMoviePhysicalShape = sphere(ZERO);
  const separating: IAutoMovieProjectileFirstContactContinuousPose = ProjectileMovingPartFixture.rising(0.5);

  it("returns separating tangent spheres at the quadratic root and keeps closing, opaque, unmarked and other contacts", () => {
    const moving: Collider = createProjectileShapeCollider("moving", base, separating);
    assert.ok(matches(query(BALL, [moving], "moving"), "moving", 0.5, { x: 0, y: 0.375, z: 0 }));
    assert.ok(matches(query(BALL, [createProjectileShapeCollider("moving", base, ProjectileMovingPartFixture.rising(1))], "moving"), "moving", 0, { x: 0, y: 0.125, z: 0 }));
    assert.equal(query(BALL, [createProjectileShapeCollider("moving", base, separating.at)], "moving")?.time, 0);
    assert.equal(query(BALL, [moving])?.time, 0);
    const other: Collider = createProjectileShapeCollider("other", base, { position: { x: 0.25, y: 0.25, z: 0 }, rotation: IDENTITY });
    assert.ok(matches(query(BALL, [moving, other], "moving"), "other", 0, { x: 0.125, y: 0.25, z: 0 }, { x: -1, y: 0, z: 0 }));
  });

  it("keeps each tagged pose's own semantics and a static pose with an undefined bound static", () => {
    const still: IAutoMovieRigidTransform = separating.at(0);
    const tagged: IAutoMovieProjectileFirstContactShapePose[] = [
      { type: "static", pose: still },
      { type: "sampled", at: separating.at },
      { type: "certified", ...separating },
    ];
    for (const [index, source] of tagged.entries()) {
      const hit = query(BALL, [createProjectileShapeCollider("tagged", base, source)], index === 0 ? undefined : "tagged");
      assert.ok(hit !== null && nclose(hit.time, index === 2 ? 0.5 : 0, NATIVE), source.type);
    }
    const fixed: Collider = createProjectileShapeCollider("fixed", base, Object.assign({}, still, { bound: undefined }));
    assert.ok(fixed.speed?.(0, 1) === 0 && fixed.nearest(still.position, still.position, 0).distance < 0);
  });

  it("certifies only a bounded prefix, so a nonlinear path's return and a re-entry inside the prefix stay visible", () => {
    const curved: IAutoMovieProjectileFirstContactContinuousPose = {
      at: (seconds) => ({ position: { x: 0, y: 0.5 * seconds + 0.125 * seconds * seconds, z: 0 }, rotation: IDENTITY }),
      bound: (start, limit) => {
        const end: number = Math.min(limit, start + 0.0625);
        return { end, referenceVelocity: { x: 0, y: 0.5 + 0.25 * start, z: 0 }, velocityError: 0.25 * (end - start), angularSpeed: 0 };
      },
    };
    // Gap 0.5t - t² - 0.125t² = 0 at t = 4/9.
    const back: number = 4 / 9;
    assert.ok(matches(query(BALL, [createProjectileShapeCollider("curved", base, curved)], "curved"), "curved", back, { x: 0, y: 0.125 + 0.5 * back + 0.125 * back ** 2, z: 0 }));
    // The gap DIP t (t - 0.02)(t - 0.04) opens, closes at 0.02 s and is open again at the 0.0625 s prefix end.
    const DIP: number = 100;
    const dipping: IAutoMovieProjectileFirstContactContinuousPose = {
      at: (seconds) => ({ position: { x: 0, y: seconds - seconds * seconds - DIP * seconds * (seconds - 0.02) * (seconds - 0.04), z: 0 }, rotation: IDENTITY }),
      bound: (start, limit) => {
        const end: number = Math.min(limit, start + 0.0625);
        // |v - 1| <= 2t + DIP (3t² + 0.12t + 0.0008), increasing for t >= 0.
        return { end, referenceVelocity: UP, velocityError: 2 * end + DIP * (3 * end * end + 0.12 * end + 0.0008), angularSpeed: 0 };
      },
    };
    const dipped = query(BALL, [createProjectileShapeCollider("dipping", base, dipping)], "dipping");
    assert.ok(matches(dipped, "dipping", 0, { x: 0, y: 0.125, z: 0 }) || matches(dipped, "dipping", 0.02, { x: 0, y: 0.1446, z: 0 }));
    const glancing: IAutoMovieProjectile = { ...BALL, velocity: { x: 2, y: 1, z: 0 } };
    assert.ok(matches(query(glancing, [createProjectileShapeCollider("wide", hull(2), separating)], "wide"), "wide", 0.5, { x: 1, y: 0.375, z: 0 }));
  });

  it("departs a yawing hull from a shallow overlap at its quadratic root while another part of the actor stays eligible", () => {
    const depth: number = 1 / 1024;
    const overlapping: IAutoMovieProjectile = { ...BALL, origin: { x: 0, y: 0.25 - depth, z: 0 } };
    // Gap -depth + 0.5t - t² = 0.
    const back: number = (0.5 + Math.sqrt(0.25 - 4 * depth)) / 2;
    const actor = ProjectileMovingPartFixture.part({ velocity: { x: 0, y: 0.5, z: 0 }, axis: UP, angularVelocity: 0.125, angularBound: 0.2 });
    const torso: Collider = createProjectileShapeCollider("actor:torso", hull(), actor);
    assert.ok(nclose(torso.distance!(overlapping.origin, overlapping.origin, 0) - RADIUS, -depth, 1e-12));
    assert.equal(query(overlapping, [torso])?.time, 0);
    assert.ok(matches(query(overlapping, [torso], "actor:torso"), "actor:torso", back, { x: 0, y: 0.125 + 0.5 * back, z: 0 }));
    const wrist: Collider = createProjectileShapeCollider("actor:wrist", sphere({ x: 0.25, y: overlapping.origin.y, z: 0 }), actor);
    assert.ok(matches(query(overlapping, [torso, wrist], "actor:torso"), "actor:wrist", 0, { x: 0.125, y: overlapping.origin.y, z: 0 }, { x: -1, y: 0, z: 0 }));
  });

  it("keeps the pair under rotational reach or no bound, refuses a malformed bound or nonrigid pose, and keeps a later launch clock", () => {
    const offset: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    const lever: Collider = createProjectileShapeCollider("lever", sphere(offset), ProjectileMovingPartFixture.part({ axis: offset, angularVelocity: 1 }));
    assert.equal(query({ origin: { x: 1, y: 0.25, z: 0 }, velocity: { x: 0, y: 0.5, z: 0 }, gravity: ZERO }, [lever], "lever")?.time, 0);
    assert.equal(query(BALL, [createProjectileShapeCollider("unavailable", base, { ...separating, bound: () => undefined })], "unavailable")?.time, 0);
    const malformed: Collider = createProjectileShapeCollider("malformed", base, {
      ...separating,
      bound: (_start, end) => ({ end, referenceVelocity: ZERO, velocityError: -1, angularSpeed: 0 }),
    });
    assert.throws(() => query(BALL, [malformed], "malformed"));
    const nonRigid: Collider = createProjectileShapeCollider("nonrigid", base, {
      ...separating,
      at: (seconds) => ({ position: separating.at(seconds).position, rotation: { x: 0, y: 0, z: 0, w: seconds === 0 ? 1 : 2 } }),
    });
    assert.throws(() => query(BALL, [nonRigid], "nonrigid"));
    const later: IAutoMovieProjectile = { ...BALL, origin: { x: 0, y: -1.75, z: 0 }, velocity: { x: 0, y: 3, z: 0 } };
    const rising: Collider = createProjectileShapeCollider("later", base, ProjectileMovingPartFixture.rising(0.5, 1));
    assert.ok(matches(query(later, [rising], "later", 1), "later", 1.5, { x: 0, y: 0.375, z: 0 }));
  });
});

describe("findFirstProjectileContact round colliders", () => {
  const placed: IAutoMovieRigidTransform = { position: ZERO, rotation: IDENTITY };
  const ball: IAutoMoviePhysicalShape = { id: "ball", kind: "sphere", material: "wood", radius: 0.25, transform: placed };
  const capsule: IAutoMoviePhysicalShape = { ...ball, id: "capsule", kind: "capsule", halfLength: 1 };
  const sphere: Collider = createProjectileShapeCollider(ball.id, ball, placed);
  const post: Collider = createProjectileShapeCollider(capsule.id, capsule, placed);
  const plane: Collider = createProjectilePlaneCollider("plane", { x: 0.25, y: 0, z: 0 }, { x: 1, y: 0, z: 0 });
  // x(t) = 1.5 - t - 2t²: two quarter-metre radii first touch on the x axis at x = 0.5, at 0.5 s.
  const flight = (origin: IAutoMovieVector3, gravity: number = -4): IAutoMovieProjectile => ({
    origin,
    velocity: { x: -1, y: 0, z: 0 },
    gravity: { x: gravity, y: 0, z: 0 },
    attitude: { kind: "fixed" },
  });
  const hit = (y: number, colliders: readonly Collider[], span = { start: 0, end: 1 }, tail?: IAutoMovieVector3, thickness: number = 5) =>
    findFirstProjectileContact(flight({ x: 1.5, y, z: 0 }), colliders, span, { radius: 0.25, thickness, ...(tail === undefined ? {} : { tail }) });
  /** The upper cap 0.25 m below a path at y = 1.25 is met at a horizontal separation of sqrt(0.5² - 0.25²). */
  const capTime: number = (Math.sqrt(13 - 2 * Math.sqrt(3)) - 1) / 4;

  it("closes exactly at a clipped endpoint, agrees with conservative advancement and keeps tie order against a plane", () => {
    const first = hit(0, [sphere], { start: 0.25, end: 0.5 });
    assert.ok(first?.time === 0.5 && first.collider === "ball" && first.point.x === 0.25 && first.normal?.x === 1);
    // A copy of the collider's readers is opaque, so it is scanned on a 0.125 s grid.
    const advanced = hit(0, [{ ...sphere }], undefined, undefined, 0.625);
    assert.ok(advanced !== null && Math.abs(advanced.time - first.time) <= 1e-9);
    assert.deepEqual([hit(0, [sphere, plane])?.collider, hit(0, [plane, sphere])?.collider], ["ball", "plane"]);
  });

  it("meets a capsule's shaft only inside its span, its cap above it, and a sphere's double root without a sign change", () => {
    assert.ok(hit(0.5, [post])?.time === 0.5 && hit(2, [post]) === null && hit(-1, [sphere], undefined, { x: 0, y: 2, z: 0 })?.time === 0.5);
    const cap = hit(1.25, [post]);
    assert.ok(cap !== null && Math.abs(cap.time - capTime) <= 1e-14 && Math.abs(cap.point.y - 1.125) <= 1e-14 && Math.abs((cap.normal?.y ?? 0) - 0.5) <= 1e-14);
    // At y = 0.5 the path only grazes the sphere at x = 0.
    const tangent = hit(0.5, [sphere]);
    assert.ok(tangent !== null && Math.abs(tangent.time - (Math.sqrt(13) - 1) / 4) <= 1e-14 && Math.abs(tangent.point.y - 0.25) <= 1e-14);
  });

  it("touches crossing shafts at their interiors, grazes at the minimum of x, and lets a shifted tip reach the shaft first", () => {
    const shafts = (projectile: IAutoMovieProjectile, tail: IAutoMovieVector3, span = { start: 0, end: 1 }) =>
      findFirstProjectileContact(projectile, [post], span, { radius: 0.25, thickness: 5, tail });
    const slanted: IAutoMovieVector3 = { x: 0, y: 0.5, z: 2 };
    const crossing = shafts(flight({ x: 1.5, y: -0.25, z: -1 }), slanted);
    assert.ok(crossing?.time === 0.5 && Math.abs(crossing.point.x - 0.25) <= 1e-14 && Math.abs((crossing.normal?.x ?? 0) - 1) <= 1e-14);
    // x(t) = 0.5 + (t - 0.5)².
    assert.equal(shafts(flight({ x: 0.75, y: -0.25, z: -1 }, 2), slanted)?.time, 0.5);
    const tip = shafts(flight({ x: 1.5, y: 0, z: 0.25 }), { x: 0, y: 0, z: 2 });
    assert.ok(tip !== null && Math.abs(tip.time - capTime) <= 1e-14 && Math.abs((tip.normal?.z ?? 0) - 0.5) <= 1e-14);
    // At the clipped opening the moving tip is at x = 0.5: head or tail level with either fixed cap.
    for (const y of [-1, 1])
      for (const z of [0, -2]) {
        const opening = shafts(flight({ x: 1.5, y, z }), { x: 0, y: 0, z: 2 }, { start: 0.5, end: 1 });
        assert.ok(opening !== null && opening.time === 0.5 && opening.collider === "capsule", `${y}, ${z}`);
        assert.ok(Math.abs(opening.point.x - 0.25) <= 1e-14 && Math.abs(opening.point.y - y) <= 1e-14 && Math.abs(opening.point.z) <= 1e-14);
        assert.ok(Math.abs((opening.normal?.x ?? 0) - 1) <= 1e-14);
      }
  });

  it("extends a parallel shaft's axial reach whichever way the moving shaft points", () => {
    assert.deepEqual([hit(2.5, [post], undefined, { x: 0, y: -2, z: 0 })?.time, hit(-2.5, [post], undefined, { x: 0, y: 2, z: 0 })?.time], [0.5, 0.5]);
  });
});
