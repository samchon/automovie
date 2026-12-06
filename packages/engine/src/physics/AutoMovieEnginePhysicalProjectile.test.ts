import type {
  IAutoMovieHit,
  IAutoMovieProjectile,
  IAutoMovieProjectileContinue,
  IAutoMovieProjectileFirstContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PhysicalTolerance } from "../../../../tooling/test-runner/src/support/engine/PhysicalTolerance";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineAir, AutoMovieEnginePhysicalProjectile as Projectile, AutoMovieEnginePhysics } from "../index";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";

const gravity = 9.80665;
const projectile: IAutoMovieProjectile = {
  origin: { x: 0.3, y: 1.25, z: -0.2 },
  velocity: { x: 0, y: 0, z: 0 },
  gravity: { x: 0, y: -gravity, z: 0 },
};
const upward = { x: 0, y: 1, z: 0 };
const span = { start: 0, end: 2 };

describe("AutoMovieEnginePhysicalProjectile.firstContact", () => {
  test("finds the exact floor contact even with a coarse search thickness", () => {
    const floor = Projectile.planeCollider("floor", { x: 0, y: 0, z: 0 }, upward);
    // The sphere drops 1.2 meters before the floor meets its radius.
    const expected = Math.sqrt(2.4 / gravity);
    for (const thickness of [0.01, 5]) {
      const first = Projectile.firstContact(projectile, [floor], span, {
        radius: 0.05,
        thickness,
      });
      assert.ok(first);
      assert.equal(first.collider, "floor");
      assert.ok(nclose(first.time, expected, 1e-12));
      assert.ok(nclose(first.point.x, 0.3, 1e-12));
      assert.ok(nclose(first.point.y, 0, 1e-12));
      assert.equal(first.normal?.y, 1);
    }
  });

  test("owns an initial contact and leaves the opposite plane untouched", () => {
    const props = { radius: 0.05, thickness: 0.01 };
    const ceiling = Projectile.planeCollider(
      "ceiling",
      { x: 0, y: 3, z: 0 },
      { x: 0, y: -1, z: 0 },
    );
    const resting = Projectile.planeCollider(
      "resting",
      { x: 0, y: 1.25, z: 0 },
      upward,
    );
    assert.equal(
      Projectile.firstContact(projectile, [ceiling], span, props),
      null,
    );
    assert.equal(
      Projectile.firstContact(projectile, [resting], span, props)?.time,
      0,
    );
  });
});

const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const radius = 0.125;
const ground = Projectile.planeCollider("ground", zero, upward);

describe("AutoMovieEnginePhysicalProjectile.firstContactFlight", () => {
  test("orders a fixed plane and an opaque moving sphere by contact time then input order", () => {
    const drop: IAutoMovieProjectile = {
      origin: { x: 0, y: 1 + radius, z: 0 },
      velocity: { x: 0, y: -1, z: 0 },
      gravity: zero,
      attitude: { kind: "velocity" },
    };
    const side = { x: -1, y: 0, z: 0 };
    for (const time of [0.75, 1, 1.25]) {
      const sphere = movingSphere((t) => ({
        x: 2 * radius + time - t,
        y: drop.origin.y - t,
        z: 0,
      }));
      const hit = contact(drop, [ground, sphere]);
      if (time < 1)
        witness(hit, "sphere", time, { x: radius, y: drop.origin.y - time, z: 0 }, side);
      else witness(hit, "ground", 1, zero, upward);
      if (time === 1)
        witness(contact(drop, [sphere, ground]), "sphere", 1, { x: radius, y: radius, z: 0 }, side);
    }
  });

  test("prefers the deeper initial overlap and preserves a departing plane's later return", () => {
    const drop: IAutoMovieProjectile = {
      origin: { x: 0, y: radius / 2, z: 0 },
      velocity: { x: 0, y: -1, z: 0 },
      gravity: zero,
      attitude: { kind: "velocity" },
    };
    const close = movingSphere((t) => ({ x: radius, y: radius / 2 - t, z: 0 }));
    assert.equal(contact(drop, [ground, close])?.collider, "sphere");

    const rebound: IAutoMovieProjectile = {
      origin: { x: 0, y: radius, z: 0 },
      velocity: upward,
      gravity: { x: 0, y: -2, z: 0 },
    };
    const clear = movingSphere((t) => ({ x: 0.5, y: radius + t - t * t, z: 0 }));
    witness(contact(rebound, [clear, ground], "ground"), "ground", 1, zero, upward);
  });
});

describe("AutoMovieEnginePhysicalProjectile contact bounds", () => {
  test("combines endpoint speed and tail spin without reading position", () => {
    let positionReads = 0;
    const spinning: IAutoMovieProjectile = {
      get origin(): IAutoMovieVector3 {
        ++positionReads;
        return zero;
      },
      velocity: { x: 3, y: 4, z: 0 },
      gravity: { x: 0, y: -4, z: 0 },
      attitude: { kind: "spin", rate: 180, axis: upward },
    };
    const options = { radius, thickness: 0.25, tail: { x: 0, y: 0, z: 2 } };
    // Both endpoint speeds are five and the two-meter tail turns at π rad/s.
    const expected = 5 + 2 * Math.PI;
    assert.ok(
      nclose(
        Projectile.prepareContactSpeed(spinning, options)(span),
        expected,
        PhysicalTolerance.ROUNDING,
      ),
    );
    assert.ok(
      nclose(
        Projectile.prepareContactStep(spinning, options)(span),
        options.thickness / expected,
        PhysicalTolerance.ROUNDING,
      ),
    );
    assert.equal(positionReads, 0);
  });
});

describe("AutoMovieEnginePhysicalProjectile.dragFlight", () => {
  const still = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

  test("leaves a zero drag factor's speed unbounded under gravity and still finds a thin sphere it falls through", () => {
    const sphere = Projectile.shapeCollider("sphere", { id: "sphere", material: "solid", kind: "sphere", radius: 0.1, transform: still }, { type: "static", pose: still });
    for (const zero of ["coefficient", "area", "density"] as const) {
      const dropped: IAutoMovieProjectile = {
        origin: { x: 0, y: 1, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
        gravity: { x: 0, y: -10, z: 0 },
        drag: { coefficient: 1, area: 1, density: 1, mass: 1, [zero]: 0 },
      };
      assert.equal(Projectile.dragFlight(dropped).fastest, Infinity, zero);
      // It reaches the sphere's top, 0.9 m down, at sqrt(2 0.9 / 10) s.
      const hit = Projectile.firstContact(dropped, [sphere], { start: 0, end: 1 }, { radius: 0, thickness: 0.05 });
      assert.ok(hit !== null && nclose(hit.time, Math.sqrt(0.18), PhysicalTolerance.CONTACT_TIME), zero);
    }
  });

  test("bounds a weightless flight by its launch speed and holds the launch before it", () => {
    const coasting = Projectile.dragFlight({ origin: { x: 0, y: 0, z: 0 }, velocity: { x: 3, y: 4, z: 0 }, gravity: { x: 0, y: 0, z: 0 }, drag: { coefficient: 0, area: 1, mass: 1 } });
    assert.ok(nclose(coasting.fastest, 5));
    const interval = coasting.interval(-1);
    assert.ok(nclose(coasting.at(-1).position.y, 0) && nclose(interval.start, 0) && nclose(interval.end, coasting.step));
  });

  test("refuses an unbounded read and a drag factor that overflows binary64", () => {
    const coasting = Projectile.dragFlight({ origin: { x: 0, y: 0, z: 0 }, velocity: { x: 3, y: 4, z: 0 }, gravity: { x: 0, y: 0, z: 0 }, drag: { coefficient: 0, area: 1, mass: 1 } });
    assert.throws(() => coasting.at(Infinity), { name: "RangeError", message: "projectile flight time must be bounded" });
    assert.throws(() => coasting.interval(Infinity), { name: "RangeError", message: "projectile flight time must be bounded" });
    assert.throws(
      () =>
        Projectile.dragFlight({
          origin: { x: 0, y: 0, z: 0 },
          velocity: { x: 3, y: 4, z: 0 },
          gravity: { x: 0, y: 0, z: 0 },
          drag: { coefficient: Number.MAX_VALUE, area: Number.MAX_VALUE, density: 1, mass: 1 },
        }),
      { name: "RangeError", message: "projectile drag factor overflows binary64" },
    );
  });
});


function movingSphere(
  position: (seconds: number) => IAutoMovieVector3,
): IAutoMovieProjectileFirstContact.ICollider {
  const rotation = { ...zero, w: 1 };
  return Projectile.shapeCollider(
    "sphere",
    {
      kind: "sphere",
      id: "moving-sphere",
      material: "fixture",
      radius,
      transform: { position: zero, rotation },
    },
    {
      type: "sampled",
      at: (time) => ({ position: position(time), rotation }),
    },
  );
}

function contact(
  flight: IAutoMovieProjectile,
  colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
  departing?: string,
): IAutoMovieHit | null {
  return Projectile.firstContactFlight(
    flight,
    colliders,
    { start: 0, end: 1.5 },
    { radius, thickness: 0.25, ...(departing === undefined ? {} : { departing }) },
  ).hit;
}

function witness(
  hit: IAutoMovieHit | null,
  collider: string,
  time: number,
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): void {
  assert.ok(hit);
  assert.equal(hit.collider, collider);
  assert.ok(nclose(hit.time, time, PhysicalTolerance.CONTACT_TIME));
  assert.ok(vclose(hit.point, point, PhysicalTolerance.ROUNDING));
  assert.ok(hit.normal);
  assert.ok(vclose(hit.normal, normal, PhysicalTolerance.ROUNDING));
}

describe("AutoMovieEnginePhysicalProjectile.firstContact against shapes", () => {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const pose = { position: zero, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  /** A 0.06 m-thick, 1 m-tall standing capsule at (x, 1, z). */
  const post = (z: number, x: number) => ({
    id: "post",
    material: "wood",
    kind: "capsule" as const,
    radius: 0.03,
    halfLength: 0.5,
    transform: { position: { x, y: 1, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  // An arrow 0.7 m long flying point first at 60 m/s along +z without gravity.
  const arrow: IAutoMovieProjectile = { origin: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: 0, z: 60 }, gravity: zero, attitude: { kind: "fixed" } };
  const arrowOptions = { radius: 0, tail: { x: 0, y: 0, z: -0.7 }, thickness: 0.06 };

  test("meets a thin post 10 m ahead at its analytic entry, facing back, identically through an opaque nearest reader", () => {
    const shape = post(10, 0);
    const hit = Projectile.firstContact(arrow, [Projectile.shapeCollider("post", shape, { type: "static", pose })], { start: 0, end: 1 }, arrowOptions);
    assert.ok(hit !== null && nclose(hit.time, (10 - 0.03) / 60, PhysicalTolerance.CONTACT_TIME));
    assert.ok(AutoMovieEngineVector3.dot(hit.normal!, { x: 0, y: 0, z: -1 }) >= 1 - PhysicalTolerance.CONVERGED);
    const nearest = AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape);
    const opaque = Projectile.firstContact(arrow, [{ id: "post", nearest: (a, b) => nearest(pose, a, b) }], { start: 0, end: 1 }, arrowOptions);
    assert.deepEqual([opaque?.collider, opaque?.time, opaque?.point, opaque?.normal], [hit.collider, hit.time, hit.point, hit.normal]);
  });

  test("lands a dropped ball on the ground at sqrt(2h/g) and passes between two posts", () => {
    const drop = Projectile.firstContact(
      { origin: { x: 0, y: 1, z: 0 }, velocity: zero, gravity: { x: 0, y: -gravity, z: 0 } },
      [Projectile.planeCollider("ground", zero, upward)],
      { start: 0, end: 2 },
      { radius: 0, thickness: 0.05 },
    );
    assert.ok(drop !== null && nclose(drop.time, Math.sqrt(2 / gravity), PhysicalTolerance.CONTACT_TIME) && drop.normal!.y >= 1 - PhysicalTolerance.ACCUMULATED);
    const between = [
      Projectile.shapeCollider("left", post(10, 0.2), { type: "sampled", at: () => pose }),
      Projectile.shapeCollider("right", post(10, -0.2), { type: "sampled", at: () => pose }),
    ];
    assert.equal(Projectile.firstContact(arrow, between, { start: 0, end: 1 }, arrowOptions), null);
  });

  test("keeps the initial contact of a dense drag turn its outgoing velocity cannot certify", () => {
    // A weightless drag launch with h k v = 12/5 rises from phase 0.15 to 0.3 of
    // its first 1/60 s step and falls back below its phase-0.15 height by 0.75.
    const step: number = 1 / 60;
    const speed: number = 1e-6;
    const dragged: IAutoMovieProjectile = { origin: zero, velocity: { x: 0, y: speed, z: 0 }, gravity: zero, drag: { coefficient: (2 * 12) / 5 / (step * speed), area: 1, density: 1, mass: 1 } };
    const launch: IAutoMovieProjectile = { ...dragged, flight: Projectile.dragFlight(dragged) };
    const at = AutoMovieEngineAir.prepareProjectile(launch);
    const start: number = 0.15 * step;
    const initial = at(start);
    assert.ok(initial.velocity.y > 0 && at(0.3 * step).position.y > initial.position.y && at(0.75 * step).position.y < initial.position.y);
    const plane = Projectile.planeCollider("dense-turn", initial.position, upward);
    const turn = Projectile.firstContact(launch, [plane], { start, end: 0.75 * step }, { radius: 0, thickness: Number.MAX_VALUE, departing: plane.id });
    assert.deepEqual([turn?.collider, turn?.time], [plane.id, start]);
  });
});

describe("AutoMovieEnginePhysicalProjectile.prepareContinueFlight", () => {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const down: IAutoMovieVector3 = { x: 0, y: -gravity, z: 0 };
  const ceiling: IAutoMovieProjectile = { origin: { x: 0, y: 10, z: 0 }, velocity: { x: 0, y: 0.1, z: 0 }, gravity: down };
  const hit: IAutoMovieHit = { time: 0, point: ceiling.origin, normal: { x: 0, y: -1, z: 0 }, collider: "ceiling" };
  const elastic = { kind: "bounce", restitution: 1, friction: 0, roll: { radius: 0.1, resistance: 0.1 } } as const;

  test("lets a surface push, never pull: a ceiling rebound falls away and a ceiling roll is refused", () => {
    const away = Projectile.prepareContinueFlight(ceiling, elastic)(hit);
    assert.ok(away.kind === "flight" && away.projectile.velocity.y === -0.1);
    assert.ok(Projectile.prepareContinued(away)(1).position.y < 10);
    // The floor's twin would rise 0.1^2 / 2g, under the 0.1 m radius, so it rolls at 0.1 g.
    const floor = Projectile.prepareContinueFlight({ origin: zero, velocity: { x: 0, y: -0.1, z: 0 }, gravity: down }, elastic)({ ...hit, point: zero, normal: upward, collider: "floor" });
    assert.ok(floor.kind === "roll" && floor.deceleration === 0.1 * gravity);
    assert.throws(() => Projectile.prepareContinueFlight(ceiling, { kind: "roll", resistance: 0.1 })(hit), RangeError);
  });

  test("bounces and rolls weightlessly without decelerating", () => {
    const neutral = Projectile.prepareContinueFlight({ ...ceiling, gravity: zero }, elastic)(hit);
    assert.ok(neutral.kind === "flight" && neutral.projectile.velocity.y === -0.1);
    const rolling = Projectile.prepareContinueFlight({ ...ceiling, gravity: zero, velocity: { x: 2, y: 0, z: 0 } }, { kind: "roll", resistance: 0.1 })(hit);
    assert.ok(rolling.kind === "roll" && rolling.deceleration === 0);
    const rolled = Projectile.prepareContinued(rolling)(1);
    assert.deepEqual([rolled.position, rolled.velocity.x], [{ x: 2, y: 10, z: 0 }, 2]);
  });

  test("admits a roll by the rebound's height against its radius and refuses a negative radius or resistance", () => {
    const ground: IAutoMovieHit = { time: 0, point: zero, normal: upward };
    const flight = (y: number): IAutoMovieProjectile => ({ origin: zero, velocity: { x: 3, y: -2, z: 0 }, gravity: { x: 0, y, z: 0 } });
    const bounce = (roll?: { radius: number; resistance: number }) => ({ kind: "bounce", restitution: 1, friction: 0, ...(roll === undefined ? {} : { roll }) }) as const;
    for (const y of [-8, 0, 8]) {
      for (const field of ["radius", "resistance"] as const)
        assert.throws(() => Projectile.prepareContinueFlight(flight(y), bounce({ radius: 0.125, resistance: 0.5, [field]: -Number.MIN_VALUE }))(ground), {
          name: "RangeError",
          message: new RegExp(field),
        });
      // No roll, or a radius up to the rebound's 2^2 / 16 m height, stays in flight.
      for (const radius of [undefined, 0, 0.25]) {
        const continued = Projectile.prepareContinueFlight(flight(y), bounce(radius === undefined ? undefined : { radius, resistance: 2 }))(ground);
        assert.ok(continued.kind === "flight");
        assert.deepEqual(continued.projectile.velocity, { x: 3, y: 2, z: 0 });
      }
    }
    for (const resistance of [0, 2]) {
      const continued = Projectile.prepareContinueFlight(flight(-8), bounce({ radius: 0.5, resistance }))(ground);
      assert.ok(continued.kind === "roll" && continued.deceleration === resistance * 8);
      assert.deepEqual(continued.velocity, { x: 3, y: 0, z: 0 });
    }
  });
});

describe("AutoMovieEnginePhysicalProjectile bounce, roll, stick and pass", () => {
  const ground = Projectile.planeCollider("ground", { x: 0, y: 0, z: 0 }, upward);
  const drop: IAutoMovieProjectile = { origin: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: 0, z: 0 }, gravity: { x: 0, y: -gravity, z: 0 } };
  /** The next ground contact, searched from zero past the ground just left. */
  const first = (p: IAutoMovieProjectile): IAutoMovieHit => Projectile.firstContact(p, [ground], { start: 0, end: 5 }, { departing: ground.id, radius: 0, thickness: 0.05 })!;
  const level: IAutoMovieHit = { time: 0, point: { x: 0, y: 0, z: 0 }, normal: upward };

  test("rebounds at half the speed to a quarter of the height and rolls once e^2 h falls under the radius", () => {
    const after = Projectile.prepareContinueFlight(drop, { kind: "bounce", restitution: 0.5, friction: 0 })(first(drop));
    assert.ok(after.kind === "flight" && nclose(after.projectile.velocity.y ** 2 / (2 * gravity), 0.25, 1e-3));
    // Candidate rebound heights 0.25, 0.0625 and 0.015625 m against a 0.0365 m radius.
    let current: IAutoMovieProjectile = { ...drop, velocity: { x: 1, y: 0, z: 0 } };
    const kinds: string[] = [];
    for (let k: number = 0; k < 3; ++k) {
      const next = Projectile.prepareContinueFlight(current, { kind: "bounce", restitution: 0.5, friction: 0, roll: { radius: 0.0365, resistance: 0.1 } })(first(current));
      kinds.push(next.kind);
      if (next.kind === "flight") current = next.projectile;
    }
    assert.deepEqual(kinds, ["flight", "flight", "roll"]);
  });

  test("stops a 2 m/s roll v^2 / 2cg beyond its touchdown and rests a stick its depth along the velocity", () => {
    const touchdown: IAutoMovieProjectile = { ...drop, origin: { x: 0, y: 0.0001, z: 0 }, velocity: { x: 2, y: -0.01, z: 0 } };
    const rolling = Projectile.prepareContinueFlight(touchdown, { kind: "roll", resistance: 0.1 })(first(touchdown));
    assert.ok(rolling.kind === "roll");
    const stop: number = rolling.origin.x + (2 * 2) / (2 * 0.1 * gravity);
    const rest = Projectile.prepareContinued(rolling)(100);
    assert.ok(nclose(rest.position.x, stop, Number.EPSILON * stop * 2 ** 4) && AutoMovieEngineVector3.length(rest.velocity) === 0);
    const stuck = Projectile.prepareContinueFlight(drop, { kind: "stick", depth: 0.02 })(first(drop));
    assert.ok(stuck.kind === "rest" && nclose(stuck.position.y, -0.02, 1e-4));
  });

  test("bounds restitution and speed loss to [0, 1] while friction, resistance and depth only stay nonnegative", () => {
    const flight: IAutoMovieProjectile = { origin: { x: 0, y: 0, z: 0 }, velocity: { x: 2, y: -1, z: 0 }, gravity: { x: 0, y: 0, z: 0 } };
    const share = (kind: "bounce" | "pass", value: number): IAutoMovieProjectileContinue.IOutcome =>
      kind === "bounce" ? { kind, restitution: value, friction: 0 } : { kind, loss: value };
    for (const kind of ["bounce", "pass"] as const) {
      for (const value of [-Number.MIN_VALUE, 1 + Number.EPSILON, 2]) assert.throws(() => Projectile.prepareContinueFlight(flight, share(kind, value))(level), RangeError, `${kind} ${value}`);
      for (const value of [0, 0.5, 1]) {
        const continued = Projectile.prepareContinueFlight(flight, share(kind, value))(level);
        assert.ok(continued.kind === "flight");
        assert.deepEqual([continued.projectile.velocity.x, continued.projectile.velocity.y], kind === "bounce" ? [2, value] : [2 * (1 - value), -(1 - value)]);
      }
    }
    const gripping = Projectile.prepareContinueFlight(flight, { kind: "bounce", restitution: 0.5, friction: 2 })(level);
    assert.ok(gripping.kind === "flight");
    assert.deepEqual([gripping.projectile.velocity.x, gripping.projectile.velocity.y], [0, 0.5]);
    const resisted = Projectile.prepareContinueFlight({ ...flight, gravity: { x: 0, y: -gravity, z: 0 } }, { kind: "roll", resistance: 2 })(level);
    assert.ok(resisted.kind === "roll" && resisted.deceleration === 2 * gravity);
    const deep = Projectile.prepareContinueFlight(flight, { kind: "stick", depth: 2 })(level);
    assert.ok(deep.kind === "rest" && nclose(AutoMovieEngineVector3.length(deep.position), 2, PhysicalTolerance.ROUNDING));
  });

  test("lets a spinning shell's friction stop at rolling, slide by Coulomb otherwise, and return off a moving surface", () => {
    // A thin shell, radius 0.1 m and gyration 2/3, strikes level ground at (3, -1, 0) m/s.
    const oblique: IAutoMovieProjectile = { origin: { x: 0, y: 0, z: 0 }, velocity: { x: 3, y: -1, z: 0 }, gravity: { x: 0, y: 0, z: 0 } };
    const shell = { radius: 0.1, gyration: 2 / 3 };
    // Gripping ends at rolling: 3 (1 - 2/5) = 1.8 m/s, turning 1.8 / 0.1 rad/s.
    const gripped = Projectile.prepareContinueFlight(oblique, { kind: "bounce", restitution: 0.5, friction: 1, ball: shell })(level);
    assert.ok(gripped.kind === "flight" && gripped.spin !== undefined);
    assert.ok(nclose(gripped.projectile.velocity.x, 1.8, PhysicalTolerance.ROUNDING) && nclose(gripped.projectile.velocity.y, 0.5, PhysicalTolerance.ROUNDING));
    assert.ok(nclose(gripped.spin.z, -18, PhysicalTolerance.ACCUMULATED) && gripped.spin.x === 0 && gripped.spin.y === 0);
    const again = Projectile.prepareContinueFlight({ ...oblique, velocity: { x: 1.8, y: -1, z: 0 } }, { kind: "bounce", restitution: 0.5, friction: 1, ball: { ...shell, spin: gripped.spin } })(level);
    assert.ok(again.kind === "flight" && nclose(again.projectile.velocity.x, 1.8, PhysicalTolerance.ACCUMULATED));
    // Friction 0.2 slides throughout: 3 - 0.2 (1 + 0.5) = 2.7 m/s.
    const slid = Projectile.prepareContinueFlight(oblique, { kind: "bounce", restitution: 0.5, friction: 0.2, ball: shell })(level);
    assert.ok(slid.kind === "flight" && nclose(slid.projectile.velocity.x, 2.7, PhysicalTolerance.ROUNDING));
    // Falling at 1 m/s onto a surface rising at 2 m/s: 2 + 0.5 (1 + 2) = 3.5 m/s.
    const struck = Projectile.prepareContinueFlight({ ...oblique, velocity: { x: 0, y: -1, z: 0 } }, { kind: "bounce", restitution: 0.5, friction: 0, surface: { x: 0, y: 2, z: 0 } })(level);
    assert.ok(struck.kind === "flight" && struck.projectile.velocity.y === 3.5);
  });
});

describe("AutoMovieEnginePhysicalProjectile prepared drag flight", () => {
  // Horizontal quadratic drag k = ρ C A / 2m = 0.012: a coast keeps v0 / (1 + k v0 t) and travels log1p(k v0 t) / k.
  const k: number = 0.012;
  let reads: number = 0;
  const coast: IAutoMovieProjectile = {
    origin: { x: 2, y: 1, z: 0 },
    velocity: { x: 9, y: 0, z: 0 },
    gravity: {
      get x(): number {
        ++reads;
        return 0;
      },
      y: 0,
      z: 0,
    },
    drag: { density: 1, area: 0.024, mass: 1, coefficient: 1 },
  };
  const at = (v0: number, t: number) => ({ x: Math.log1p(k * v0 * t) / k, v: v0 / (1 + k * v0 * t) });
  const same = (a: { position: IAutoMovieVector3; velocity: IAutoMovieVector3 }, b: typeof a): boolean =>
    vclose(a.position, b.position, 1e-12) && vclose(a.velocity, b.velocity, 1e-12);
  const finish = (id: string, t: number) => Projectile.planeCollider(id, { x: 2 + at(9, t).x, y: 0, z: 0 }, { x: -1, y: 0, z: 0 });

  test("integrates each chunk through its last second once, then reads joins, shuffled seconds and Hermite intervals for free", () => {
    reads = 0;
    const unrestricted = Projectile.dragFlight(coast);
    const chunk: number = unrestricted.step * Projectile.DRAG_CHUNK;
    const through: number = 2.25 * chunk;
    const first: number = reads;
    unrestricted.at(through);
    const integration: number = reads;
    assert.ok(integration > first);
    reads = 0;
    const prepared = Projectile.dragFlight(coast, through);
    const lifted = Projectile.dragFlight({ ...coast, origin: { x: 2, y: 4, z: 0 }, gravity: { x: 0, y: 0, z: 0 } }, through);
    assert.ok(integration > 0 && reads === integration);
    const times: readonly number[] = [through, chunk, -1, 2 * chunk, chunk - unrestricted.step / 2, 2 * chunk + unrestricted.step / 2, through];
    const expected = times.map((t) => ({ state: unrestricted.at(t), interval: unrestricted.interval(t) }));
    const before: number = reads;
    for (const [i, t] of times.entries()) {
      const state = prepared.at(t);
      const interval = prepared.interval(t);
      const exact = at(9, Math.max(0, t));
      assert.ok(nclose(state.position.x, 2 + exact.x, 1e-8) && nclose(state.velocity.x, exact.v, 1e-8), `${t}`);
      assert.ok(same(state, expected[i]!.state) && nclose(lifted.at(t).position.y - state.position.y, 3, 1e-12));
      assert.ok(nclose(interval.start, expected[i]!.interval.start, 1e-12) && nclose(interval.end, expected[i]!.interval.end, 1e-12));
      assert.ok(same(interval.startState, expected[i]!.interval.startState) && same(interval.endState, expected[i]!.interval.endState));
    }
    assert.equal(reads, before);
    assert.throws(() => prepared.at(through + unrestricted.step), RangeError);
    assert.throws(() => prepared.interval(Infinity), RangeError);
  });

  test("lets a sweep and its playback, the rebound leg, and a later sweep each integrate only chunks no reader holds", () => {
    reads = 0;
    const reference = Projectile.dragFlight(coast);
    const chunk: number = reference.step * Projectile.DRAG_CHUNK;
    const through: number = 2.25 * chunk;
    const launch: number = reads;
    // The unrestricted reader retains its launch chunk only, replaying later chunks per read.
    reference.at(through);
    const following: number = reads - launch;
    const times: readonly number[] = [through, chunk, 2 * chunk, through];
    const expected = times.map((t) => reference.at(t));
    reads = 0;
    // The sweep integrates the two chunks after the launch once and its reader retains them.
    const contact = Projectile.firstContactFlight({ ...coast, flight: reference }, [finish("finish", through)], { start: 0, end: 5 * chunk }, { radius: 0, thickness: 1 });
    assert.ok(contact.hit && contact.projectile.flight && nclose(contact.hit.time, through, 1e-6));
    assert.equal(reads, following);
    for (const [i, t] of times.entries()) {
      assert.ok(same(contact.projectile.flight.at(t), expected[i]!), `${t}`);
      contact.projectile.flight.interval(t);
    }
    assert.equal(reads, following);
    // The rebound leaves the wall at half the speed and coasts back under the same drag.
    const segment = Projectile.prepareContinueFlight(contact.projectile, { kind: "bounce", restitution: 0.5, friction: 0 })(contact.hit);
    const rebound = Projectile.prepareContinued(segment, contact.hit.time + through);
    const prepared: number = reads;
    const outgoing: number = 4.5 / (1 + k * 9 * through);
    for (const elapsed of [through, 0, chunk, 2 * chunk, through]) {
      const state = rebound(contact.hit.time + elapsed);
      const back = at(outgoing, elapsed);
      assert.ok(nclose(state.position.x, 2 + at(9, through).x - back.x, 1e-6) && nclose(state.velocity.x, -back.v, 1e-6), `${elapsed}`);
    }
    assert.equal(reads, prepared);
    // A later boundary integrates the one chunk past the retained prefix, on its own reader.
    const later: number = 3.25 * chunk;
    const counted: number = reads;
    const laterFlight = Projectile.dragFlight(coast, later);
    const additional: number = reads - counted - (launch + following);
    const sweeping: number = reads;
    const again = Projectile.firstContactFlight(contact.projectile, [finish("later finish", later)], { start: through, end: 4 * chunk }, { radius: 0, thickness: 1 });
    assert.ok(again.hit && again.projectile.flight && nclose(again.hit.time, later, 1e-6) && additional > 0);
    assert.equal(reads - sweeping, additional);
    const swept: number = reads;
    for (const elapsed of [later, through, chunk, later]) assert.ok(same(again.projectile.flight.at(elapsed), laterFlight.at(elapsed)), `${elapsed}`);
    assert.equal(reads, swept);
    contact.projectile.flight.at(later);
    assert.equal(reads - swept, additional);
  });
});
