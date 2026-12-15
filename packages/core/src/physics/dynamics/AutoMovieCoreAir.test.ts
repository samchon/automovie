import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMovieProjectile, IAutoMovieProjectileState, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreSequence, AutoMovieCorePhysicalProjectile } from "../../index";
import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { AutoMovieCoreAir } from "./AutoMovieCoreAir";
import { AutoMovieCoreGravity } from "./AutoMovieCoreGravity";

/** Rounding of a few closed-form products, metres and radians. */
const ROUNDING: number = 1e-9;

const G10: IAutoMovieVector3 = { x: 0, y: -10, z: 0 };

describe("AutoMovieCoreAir.prepareProjectile", () => {
  it("follows the constant-acceleration closed form from the launch", () => {
    const arc = AutoMovieCoreAir.prepareProjectile({ origin: { x: 0, y: 10, z: 0 }, velocity: { x: 5, y: 0, z: 0 }, gravity: G10 })(1);
    assert.ok(vclose(arc.position, { x: 5, y: 5, z: 0 }, ROUNDING) && vclose(arc.velocity, { x: 5, y: -10, z: 0 }, ROUNDING));
    // Straight up at 10 m/s tops out at 1 s, 5 m up.
    const apex = AutoMovieCoreAir.prepareProjectile({ origin: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 10, z: 0 }, gravity: G10 })(1);
    assert.ok(vclose(apex.position, { x: 0, y: 5, z: 0 }, ROUNDING) && vclose(apex.velocity, { x: 0, y: 0, z: 0 }, ROUNDING));
    const start = AutoMovieCoreAir.prepareProjectile({ origin: { x: 1, y: 2, z: 3 }, velocity: { x: 4, y: 5, z: 6 }, gravity: G10 })(0);
    assert.ok(vclose(start.position, { x: 1, y: 2, z: 3 }, ROUNDING) && vclose(start.velocity, { x: 4, y: 5, z: 6 }, ROUNDING));
  });

  it("reads zero drag as the closed form and quadratic drag as a slowing, shortened, repeatable flight", () => {
    const origin: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const velocity: IAutoMovieVector3 = { x: 12, y: 9, z: -3 };
    const zeroAt = AutoMovieCoreAir.prepareProjectile({ origin, velocity, gravity: AutoMovieCoreGravity.down(), drag: { coefficient: 0, area: 0.01, mass: 1 } });
    for (let k: number = 0; k <= 20; ++k) {
      const t: number = k / 10;
      const closed = AutoMovieCoreVector3.add(AutoMovieCoreVector3.add(origin, AutoMovieCoreVector3.scale(velocity, t)), AutoMovieCoreVector3.scale(AutoMovieCoreGravity.down(), 0.5 * t * t));
      assert.ok(vclose(zeroAt(t).position, closed, ROUNDING), `${t} s`);
    }
    // A 2.72 kg, 0.093 m round shot at 439 m/s and 5 degrees, drag coefficient 0.47.
    const radius: number = 0.093 / 2;
    const angle: number = (5 * Math.PI) / 180;
    const shot = (drag: boolean): IAutoMovieProjectile => ({
      origin,
      velocity: { x: 0, y: 439 * Math.sin(angle), z: 439 * Math.cos(angle) },
      gravity: AutoMovieCoreGravity.down(),
      ...(drag ? { drag: { coefficient: 0.47, area: Math.PI * radius * radius, mass: 2.72 } } : {}),
    });
    const dragged = AutoMovieCoreAir.prepareProjectile(shot(true));
    const speeds: number[] = Array.from({ length: 51 }, (_, k) => AutoMovieCoreVector3.length(dragged(k / 50).velocity));
    assert.ok(speeds.every((speed, k) => k === 0 || speed < speeds[k - 1]!));
    /** The z where the flight comes back down through its launch height, at 10 ms resolution. */
    const range = (at: (t: number) => IAutoMovieProjectileState): number => {
      let t: number = 0.01;
      while (at(t).position.y > 1 && t < 60) t += 0.01;
      return at(t).position.z;
    };
    assert.ok(range(dragged) < range(AutoMovieCoreAir.prepareProjectile(shot(false))));
    assert.deepEqual(AutoMovieCoreAir.prepareProjectile(shot(true))(1.37).position, dragged(1.37).position);
  });

  it("turns only the attitude: a spin about +x, or the nose along the velocity", () => {
    const launch = { origin: { x: 0, y: 1.5, z: 0 }, velocity: { x: 0, y: 3, z: 9 }, gravity: AutoMovieCoreGravity.down() };
    const spun = AutoMovieCoreAir.prepareProjectile({ ...launch, attitude: { kind: "spin", axis: { x: 1, y: 0, z: 0 }, rate: 720 } });
    const nosed = AutoMovieCoreAir.prepareProjectile({ ...launch, attitude: { kind: "velocity" } });
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const turned = (t: number): number => Math.acos(Math.max(-1, Math.min(1, AutoMovieCoreVector3.dot(AutoMovieCoreQuaternion.rotateVector(spun(t).rotation!, up), up))));
    // 720 degrees a second: a full turn by 1 s, a quarter turn by 1/8 s.
    assert.ok(turned(1) <= ROUNDING && nclose(turned(0.125), Math.PI / 2, ROUNDING));
    for (let k: number = 0; k < 10; ++k) assert.deepEqual(spun(k / 10).position, nosed(k / 10).position);
    const state = nosed(0.4);
    const nose = AutoMovieCoreQuaternion.rotateVector(state.rotation!, { x: 0, y: 0, z: 1 });
    assert.ok(AutoMovieCoreVector3.dot(nose, AutoMovieCoreVector3.normalize(state.velocity)) >= 1 - ROUNDING);
  });
});

describe("AutoMovieCoreAir.projectileTrajectory", () => {
  const p: IAutoMovieProjectile = { origin: { x: 0, y: 1, z: 0 }, velocity: { x: 5, y: 8, z: 2 }, gravity: { x: 0, y: -9.81, z: 0 } };

  it("bakes one translation and one rotation key per frame, endpoints included, on the closed form", () => {
    const clip = AutoMovieCoreAir.projectileTrajectory("arrow", p, 1, 30);
    assert.deepEqual(
      clip.tracks.map((track) => [track.channel.kind === "node" ? track.channel.path : "", track.times.length]),
      [
        ["translation", 31],
        ["rotation", 31],
      ],
    );
    assert.ok(nclose(clip.tracks[0]!.times[30]!, 1) && nclose(clip.tracks[1]!.times[30]!, 1));
    const { sample } = AutoMovieCoreSequence.prepareSampleClip(clip);
    for (const t of [0, 0.3, 20 / 30, 1]) {
      const [x, y, z] = sample(t)[0]!.value;
      assert.ok(vclose({ x: x!, y: y!, z: z! }, { x: 5 * t, y: 1 + 8 * t - (9.81 * t * t) / 2, z: 2 * t }, 1e-6), `${t} s`);
    }
    const noseY = (t: number): number => {
      const [x, y, z, w] = sample(t)[1]!.value;
      return AutoMovieCoreQuaternion.rotateVector({ x: x!, y: y!, z: z!, w: w! }, { x: 0, y: 0, z: 1 }).y;
    };
    // Level at the 8/9.81 s apex, which falls between keys 1/30 s apart, and down by 1 s.
    assert.ok(nclose(noseY(8 / 9.81), 0, 1e-3) && noseY(1) < 0);
  });

  it("ends a solved launch on its target and refuses a zero duration or frame rate", () => {
    const origin: IAutoMovieVector3 = { x: 0, y: 1.6, z: 0 };
    const target: IAutoMovieVector3 = { x: 12, y: 1.2, z: 4 };
    const launch = AutoMovieCoreAir.prepareSolveBallisticLaunch(origin, 16, p.gravity)(target)!;
    const values = AutoMovieCoreAir.projectileTrajectory("bolt", { origin, velocity: launch.velocity, gravity: p.gravity }, launch.time, 60).tracks[0]!.values;
    assert.ok(vclose({ x: values.at(-3)!, y: values.at(-2)!, z: values.at(-1)! }, target, 2e-3));
    assert.throws(() => AutoMovieCoreAir.projectileTrajectory("arrow", p, 0, 30));
    assert.throws(() => AutoMovieCoreAir.projectileTrajectory("arrow", p, 1, 0));
  });

  it("integrates each drag chunk of a 30 s bake once, as one flight preparation does", () => {
    let reads: number = 0;
    const prop: IAutoMovieProjectile = {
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
      drag: { area: 0.024, coefficient: 1, density: 1, mass: 1 },
    };
    const flight = AutoMovieCorePhysicalProjectile.dragFlight(prop, 30);
    assert.ok(AutoMovieCorePhysicalProjectile.DRAG_CHUNK * flight.step < 30, "the bake crosses a chunk boundary");
    const prepared: number = reads;
    reads = 0;
    const translation = AutoMovieCoreAir.projectileTrajectory("ball", prop, 30, 30).tracks[0]!;
    assert.equal(reads, prepared);
    // Horizontal quadratic drag: x = x0 + ln(1 + k v0 t) / k with k = rho Cd A / 2m = 0.012.
    const last: number = translation.values.length - 3;
    assert.deepEqual([translation.times.length, translation.times.at(-1)], [901, 30]);
    assert.ok(nclose(translation.values[0]!, 2, 1e-6));
    assert.ok([2 + Math.log1p(0.012 * 9 * 30) / 0.012, 1, 0].every((value, axis) => nclose(translation.values[last + axis]!, value, 1e-6)));
  });
});

describe("AutoMovieCoreAir.prepareProjectile in moving air", () => {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  /** A unit ball at rest whose drag factor rho Cd A / 2m is 1 in a wind. */
  const blown = (wind: NonNullable<IAutoMovieProjectile["drag"]>["wind"], coefficient: number = 1): IAutoMovieProjectile => ({
    origin: zero,
    velocity: zero,
    gravity: zero,
    drag: { area: 1, coefficient, mass: 1, density: 2, wind },
  });

  /** A ball's state in the gust below: the integral of a signed sine-squared acceleration from rest. */
  function gustState(t: number): { position: number; velocity: number } {
    const phase: number = 4 * Math.PI * t;
    const ripple: number = (1 - Math.cos(phase)) / (8 * Math.PI ** 2);
    const rate: number = Math.sin(phase) / (2 * Math.PI);
    const after: number = t - 0.5;
    return t <= 0.5 ? { position: -(t ** 2) + ripple, velocity: -2 * t + rate } : { position: -0.25 + after ** 2 - after - ripple, velocity: 2 * t - 2 - rate };
  }
  // The air the ball would need to follow gustState exactly, corrected toward it by the point.
  const gust = blown((point, t) => {
    const time: number = Math.min(1, t);
    const expected = gustState(time);
    return { x: expected.velocity - 2 * Math.sin(2 * Math.PI * time) - 0.3 * (point.x - expected.position), y: 0, z: 0 };
  });

  it("coasts toward a constant tailwind analytically and reads a prepared flight without the field", () => {
    let reads: number = 0;
    const tailwind = blown(() => {
      ++reads;
      return { x: 2, y: 0, z: 0 };
    });
    const at = AutoMovieCoreAir.prepareProjectile({ ...tailwind, flight: AutoMovieCorePhysicalProjectile.dragFlight(tailwind, 1) });
    const prepared: number = reads;
    // dv/dt = (2 - v)^2: v = 2 - 2 / (1 + 2t), x = 2t - ln(1 + 2t).
    for (const t of [1, 0.21, 0, 0.8, 0.21]) {
      const state = at(t);
      assert.ok(nclose(state.position.x, 2 * t - Math.log1p(2 * t), 2e-7) && nclose(state.velocity.x, 2 - 2 / (1 + 2 * t), 2e-7), `${t} s`);
    }
    assert.ok(prepared > 0 && reads === prepared);
    const still = AutoMovieCoreAir.prepareProjectile({ ...tailwind, drag: { ...tailwind.drag!, coefficient: 0 } })(1);
    assert.deepEqual([still.position.x, still.velocity.x, reads], [0, 0, prepared]);
  });

  it("reads a gust at the world point on the flight clock, bounds its interior speed peak and keeps its clock through a pass", () => {
    const gustAt = AutoMovieCoreAir.prepareProjectile(gust);
    for (const t of [0.75, 0.15, 0.5, 1]) {
      const [observed, expected] = [gustAt(t), gustState(t)];
      assert.ok(nclose(observed.position.x, expected.position, 2e-6) && nclose(observed.velocity.x, expected.velocity, 2e-6), `${t} s`);
    }
    const options = { radius: 0, thickness: 0.01 };
    const span = { start: 0, end: 1 };
    // The speed peaks at 1 m/s at 1/2 s, inside the span.
    const speedAt = AutoMovieCorePhysicalProjectile.prepareContactSpeed(gust, options);
    assert.ok(speedAt(span) >= 1 - 2e-6 && speedAt(span) < 1.01);
    assert.throws(() => speedAt({ start: 0, end: Infinity }), RangeError);
    // The ball reaches x = -1/4 at the peak.
    const plane = AutoMovieCorePhysicalProjectile.planeCollider("screen", { x: -0.25, y: 0, z: 0 }, { x: 1, y: 0, z: 0 });
    const { hit, projectile } = AutoMovieCorePhysicalProjectile.firstContactFlight(gust, [plane], span, options);
    assert.ok(hit !== null && nclose(hit.time, 0.5, 1e-3));
    const passed = AutoMovieCorePhysicalProjectile.prepareContinueFlight(projectile, { kind: "pass", loss: 0 })(hit);
    const [state, expected] = [AutoMovieCorePhysicalProjectile.prepareContinued(passed)(0.75), gustState(0.75)];
    assert.ok(nclose(state.position.x, expected.position, 2e-6) && nclose(state.velocity.x, expected.velocity, 2e-6));
  });
});

describe("AutoMovieCoreAir.prepareSolveBallisticLaunch", () => {
  const GRAVITY: IAutoMovieVector3 = { x: 0, y: -9.81, z: 0 };
  const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  /** Whether the solved flight, re-run from its launch, is on the target at its hit time. */
  const landsOn = (
    origin: IAutoMovieVector3,
    launch: { velocity: IAutoMovieVector3; time: number } | null,
    target: IAutoMovieVector3,
    gravity: IAutoMovieVector3 = GRAVITY,
    bound: number = 1e-3,
  ): boolean => launch !== null && vclose(AutoMovieCoreAir.prepareProjectile({ origin, velocity: launch.velocity, gravity })(launch.time).position, target, bound);
  const solve = (origin: IAutoMovieVector3, speed: number, gravity: IAutoMovieVector3 = GRAVITY, arc?: "high") =>
    AutoMovieCoreAir.prepareSolveBallisticLaunch(origin, speed, gravity, arc);

  it("lands the direct arc at its speed and the later high arc on level, raised and lowered targets", () => {
    const raised: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const level: IAutoMovieVector3 = { x: 8, y: 1, z: 3 };
    const direct = solve(raised, 14)(level)!;
    const high = solve(raised, 14, GRAVITY, "high")(level)!;
    assert.ok(landsOn(raised, direct, level) && nclose(AutoMovieCoreVector3.length(direct.velocity), 14, 1e-6));
    assert.ok(landsOn(raised, high, level) && high.time > direct.time);
    for (const target of [{ x: 6, y: 4.5, z: -2 }, { x: 6, y: -1.5, z: -2 }]) assert.ok(landsOn(raised, solve(raised, 14)(target), target));
  });

  it("shoots the sightline without gravity and answers null where no launch reaches", () => {
    const raised: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const sightline: IAutoMovieVector3 = { x: 5, y: 1, z: 5 };
    assert.ok(landsOn(raised, solve(raised, 10, NONE)(sightline), sightline, NONE, 1e-6));
    assert.deepEqual([solve(raised, 10, NONE)(raised), solve(raised, 0, NONE)(sightline), solve(raised, 8)({ x: 100, y: 1, z: 0 })], [null, null, null]);
    // 6 m overhead at 10 m/s lies beyond the apex s^2 / 2g = 5.097 m.
    assert.deepEqual([solve(ORIGIN, 10)({ x: 0, y: 6, z: 0 }), solve(ORIGIN, 10, GRAVITY, "high")({ x: 0, y: 6, z: 0 })], [null, null]);
  });

  it("hits straight overhead at the rising and falling roots of 10 = 20t - g t^2 / 2", () => {
    const overhead: IAutoMovieVector3 = { x: 0, y: 10, z: 0 };
    const root: number = Math.sqrt(400 - 2 * 9.81 * 10);
    const rising = solve(ORIGIN, 20)(overhead)!;
    const falling = solve(ORIGIN, 20, GRAVITY, "high")(overhead)!;
    for (const [launch, time] of [[rising, (20 - root) / 9.81], [falling, (20 + root) / 9.81]] as const) {
      assert.ok(vclose(launch.velocity, { x: 0, y: 20, z: 0 }, 1e-9) && nclose(launch.time, time, 1e-4));
      assert.ok(landsOn(ORIGIN, launch, overhead));
    }
  });

  it("drops straight below directly or lobs up and falls past", () => {
    const below: IAutoMovieVector3 = { x: 0, y: -20, z: 0 };
    const root: number = Math.sqrt(400 + 2 * 9.81 * 20);
    const drop = solve(ORIGIN, 20)(below)!;
    const lob = solve(ORIGIN, 20, GRAVITY, "high")(below)!;
    assert.ok(vclose(drop.velocity, { x: 0, y: -20, z: 0 }, 1e-9) && nclose(drop.time, (root - 20) / 9.81, 1e-4) && landsOn(ORIGIN, drop, below));
    assert.ok(vclose(lob.velocity, { x: 0, y: 20, z: 0 }, 1e-9) && nclose(lob.time, (20 + root) / 9.81, 1e-4) && landsOn(ORIGIN, lob, below));
    const pit: IAutoMovieVector3 = { x: 0, y: -4, z: 0 };
    const short = solve(ORIGIN, 6)(pit)!;
    assert.ok(vclose(short.velocity, { x: 0, y: -6, z: 0 }, 1e-9) && nclose(short.time, (Math.sqrt(36 + 2 * 9.81 * 4) - 6) / 9.81, 1e-4) && landsOn(ORIGIN, short, pit));
  });
});

describe("AutoMovieCoreAir.solveMovingLaunch", () => {
  const ORIGIN: IAutoMovieVector3 = { x: 0, y: 1.6, z: 0 };
  const STILL: IAutoMovieVector3 = { x: 7, y: 1, z: 2 };
  /** Where a launch from the origin is after t seconds under standard gravity. */
  const flown = (velocity: IAutoMovieVector3, t: number): IAutoMovieVector3 => ({
    x: ORIGIN.x + velocity.x * t,
    y: ORIGIN.y + velocity.y * t - (AutoMovieCoreGravity.STANDARD * t * t) / 2,
    z: ORIGIN.z + velocity.z * t,
  });
  const slide = (t: number): IAutoMovieVector3 => ({ x: 6 + 3 * t, y: 1, z: 0 });

  it("leads a held target exactly as the static solve does", () => {
    const held = AutoMovieCoreAir.solveMovingLaunch(ORIGIN, () => STILL, 16)!;
    const fixed = AutoMovieCoreAir.prepareSolveBallisticLaunch(ORIGIN, 16)(STILL)!;
    assert.ok(vclose(held.velocity, fixed.velocity, 1e-6) && nclose(held.time, fixed.time, 1e-6));
    assert.ok(nclose(AutoMovieCoreVector3.length(held.velocity), 16, 1e-6) && vclose(flown(held.velocity, held.time), STILL, 1e-6));
  });

  it("meets a sliding target where it will be, and returns an unsettled lead after one iteration", () => {
    const lead = AutoMovieCoreAir.solveMovingLaunch(ORIGIN, slide, 20)!;
    // A microsecond of flight time against 3 m/s and 20 m/s is well under a millimetre.
    assert.ok(lead.time > 0 && vclose(flown(lead.velocity, lead.time), slide(lead.time), 1e-3));
    const once = AutoMovieCoreAir.solveMovingLaunch(ORIGIN, slide, 20, AutoMovieCoreGravity.down(), "direct", 1);
    assert.ok(once !== null && once.time > 0 && !nclose(once.time, lead.time, 1e-6));
    for (const iterations of [0, -1]) assert.equal(AutoMovieCoreAir.solveMovingLaunch(ORIGIN, slide, 20, AutoMovieCoreGravity.down(), "direct", iterations), null);
  });

  it("returns the iterate whose time moved least within its cap", () => {
    // x = 20 + 5 t^2 from |d| / s, each time the closed-form lower root
    // t^2 = 2 d^2 / (l + sqrt(l^2 - g^2 d^2)), l = s^2 - g dy, at g = 9.81.
    const accel = (t: number): IAutoMovieVector3 => ({ x: 20 + 5 * t * t, y: 1, z: 0 });
    let guess: number = Math.hypot(20, 1 - ORIGIN.y) / 20;
    const iterates: { time: number; residual: number }[] = [];
    for (let i: number = 0; i < 4; ++i) {
      const at = accel(guess);
      const d2: number = at.x ** 2 + (at.y - ORIGIN.y) ** 2 + at.z ** 2;
      const linear: number = 400 - 9.81 * (at.y - ORIGIN.y);
      const time: number = Math.sqrt((2 * d2) / (linear + Math.sqrt(linear ** 2 - 9.81 ** 2 * d2)));
      iterates.push({ time, residual: Math.abs(time - guess) });
      guess = time;
    }
    const closest = iterates.reduce((a, b) => (b.residual < a.residual ? b : a));
    assert.notEqual(closest, iterates[3]);
    const capped = AutoMovieCoreAir.solveMovingLaunch(ORIGIN, accel, 20, { x: 0, y: -9.81, z: 0 }, "direct", 4);
    assert.ok(capped !== null && nclose(capped.time, closest.time, 1e-9) && !nclose(capped.time, iterates[3]!.time, 1e-6));
  });

  it("answers null for a target outrunning the shot and for a zero speed", () => {
    assert.equal(AutoMovieCoreAir.solveMovingLaunch(ORIGIN, (t) => ({ x: 40 + 30 * t, y: 1, z: 0 }), 10), null);
    assert.equal(AutoMovieCoreAir.solveMovingLaunch(ORIGIN, () => STILL, 0), null);
  });

  it("hands out standard gravity as a new vector that a caller's edit cannot reach", () => {
    const edited: IAutoMovieVector3 = AutoMovieCoreGravity.down();
    edited.y = 0;
    assert.deepEqual(AutoMovieCoreGravity.down(), { x: 0, y: -AutoMovieCoreGravity.STANDARD, z: 0 });
  });
});
