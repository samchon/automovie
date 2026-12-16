import { nclose, vclose } from "@automovie/config";
import { AutoMovieCoreAir } from "@automovie/core";
import type {
  IAutoMovieMotionCall,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionFlightBounceBinding,
  IAutoMovieMotionFlightContinuation,
  IAutoMovieMotionFlightLaunchBinding,
  IAutoMovieMotionFlightPlaneBinding,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
  IAutoMovieMotionProgramError,
  IAutoMovieProjectile,
  IAutoMovieProjectileState,
  IAutoMovieMotionPropLaunch,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareLaunchPropProjectile } from "../../prop-flight/prepareLaunchPropProjectile";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { compileMotionProgram } from "../compileMotionProgram";
import type { IMotionBoundResources } from "../resources/IMotionBoundResources";
import type { IMotionTraceEvent } from "../trace/IMotionTraceEvent";

type ICompilation = ReturnType<typeof compileMotionProgram>;
type IBinding = ReturnType<IAutoMovieMotionPlan["bind"]>;

const drill: IAutoMovieMotionDefinition = {
  name: "practice",
  parameters: [
    { name: "ball", type: "flightLaunch" },
    { name: "platform", type: "flightPlane" },
    { name: "material", type: "flightBounce" },
  ],
  commands: [
    { type: "solve", source: "drop", law: { type: "flightLaunch", launch: "ball" } },
    { type: "solve", source: "meet", law: { type: "flightImpact", flight: 0, plane: "platform" } },
    { type: "solve", source: "rebound", law: { type: "flightContinuation", impact: 1, bounce: "material" } },
  ],
  outputs: [1, 2],
};

test("the finite tennis feed agrees with the displayed prop's native centre and velocity", (): void => {
  // SCENES_GAMES tennis-rally supplies the target and duration. Fix the
  // displayed release pose independently of the hand fit. Use half the
  // midpoint of the ITF tennis diameter band in BALL_BUILD_BANDS.
  const target: IAutoMovieVector3 = { x: -0.81, y: 1.28, z: 0.55 };
  const duration: number = 0.85;
  const radius: number = (0.0654 + 0.0686) / 4;
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const pose: IAutoMovieVector3 = { x: 0.25, y: 1.6, z: 5.76 };
  const release: IAutoMovieMotionPropLaunch = {
    prop: "tennis-ball", time: 2, point: pose, velocity: zero,
    sphere: { radius, centre: zero }, aim: { point: target, duration },
  };
  const place: NonNullable<ReturnType<typeof prepareLaunchPropProjectile>["value"]> = requireMotionValue(prepareLaunchPropProjectile(release, undefined));
  const ball: IAutoMovieProjectile = requireMotionValue(place(pose, { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }));
  const native: ReturnType<typeof AutoMovieCoreAir.prepareProjectile> = AutoMovieCoreAir.prepareProjectile(ball);
  const compiled: ICompilation = AutoMovieMotionCompiler.compile({ roots: [{ ...drill, outputs: [0, 1] }] });
  if (!compiled.success) assert.fail(compiled.errors[0]!.reason);
  const start: number = release.time;
  const end: number = start + duration;
  const bound: IBinding = compiled.value.bind([
    {
      type: "flightLaunch", name: "ball", generation: 1,
      value: {
        origin: ball.origin, velocity: ball.velocity, gravity: ball.gravity,
        radius, scope: { start, end },
      },
    },
    {
      type: "flightPlane", name: "platform", generation: 1,
      value: { id: "court", point: zero, normal: { ...zero, y: 1 }, velocity: zero },
    },
  ]);
  if (!bound.success) assert.fail(bound.errors[0]!.reason);
  const [feed, meeting]: readonly IAutoMovieMotionOutput[] = bound.value;
  assert.ok(feed?.type === "flightLaunch" && feed.value.success);
  // Both endpoints clear the court and the centre path is concave in Y.
  assert.ok(meeting?.type === "flightImpact" && meeting.value.success && meeting.value.value === null);
  for (const time of [end, start, start + 0.4, start + 0.1, end]) {
    const elapsed: number = time - start;
    const expected: IAutoMovieProjectileState = native(elapsed);
    const sample: IAutoMovieProjectileState = feed.value.value.at(time);
    // Both paths apply the same centre law at the identical elapsed second.
    // Any rounding difference here would expose a clock or binding change.
    assert.ok(vclose(sample.position, expected.position, 0));
    assert.ok(vclose(sample.velocity, expected.velocity, 0));
    // Subtracting the chord leaves a parabola with two known zeros and
    // downward standard acceleration (3rd CGPM, 1901). Its derivative
    // vanishes at mid-flight. Keep the timed-arrival numerical bound.
    const fraction: number = elapsed / duration;
    const weight: number = 1 - fraction;
    assert.ok(vclose(sample.position, {
      x: weight * pose.x + fraction * target.x,
      y: weight * pose.y + fraction * target.y + 9.80665 * elapsed * (duration - elapsed) / 2,
      z: weight * pose.z + fraction * target.z,
    }, 1e-12));
    assert.ok(vclose(sample.velocity, {
      x: (target.x - pose.x) / duration,
      y: (target.y - pose.y) / duration + 9.80665 * (duration / 2 - elapsed),
      z: (target.z - pose.z) / duration,
    }, 1e-12));
  }
  // The receiver point is independent of the sampled native state.
  // Keep the motion release suite's 1e-12 m timed-arrival bound.
  assert.ok(vclose(feed.value.value.at(end).position, target, 1e-12));
});

test("a solid ball returns to the court without slip and cannot silently restart without spin", (): void => {
  const compiled: ICompilation = AutoMovieMotionCompiler.compile({ roots: [drill] });
  if (!compiled.success) assert.fail(compiled.errors[0]!.reason);
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const radius: number = 0.1;
  const bound: IBinding = compiled.value.bind([
    {
      type: "flightLaunch", name: "ball", generation: 1,
      value: {
        origin: { ...zero, y: radius }, velocity: { x: 5, y: -5, z: 0 },
        gravity: { ...zero, y: -10 }, radius, scope: { start: 0, end: 1 },
      },
    },
    {
      type: "flightPlane", name: "platform", generation: 1,
      value: { id: "court", point: zero, normal: { ...zero, y: 1 }, velocity: zero },
    },
    {
      type: "flightBounce", name: "material", generation: 1,
      value: { restitution: 0.5, friction: 1, gyration: 0.4 },
    },
  ]);
  if (!bound.success) assert.fail(bound.errors[0]!.reason);
  const rebound: IAutoMovieMotionOutput | undefined = bound.value[1];
  assert.ok(rebound?.type === "flightContinuation" && rebound.value.success && rebound.value.value !== null);
  const arc: IAutoMovieMotionFlightContinuation = rebound.value.value;
  // Angular momentum about the contact gives (1 + 2/5) v = 5 at no slip.
  // This needs 10/7 m/s of tangential impulse per mass, below the 7.5 limit.
  // Allow eight binary64 roundings at the scale of each expected component.
  const tolerance: number = 8 * Number.EPSILON;
  assert.ok(vclose(arc.after.velocity, { x: 25 / 7, y: 2.5, z: 0 }, 5 * tolerance));
  assert.ok(vclose(arc.spin, { ...zero, z: -250 / 7 }, 36 * tolerance));
  // The centre starts at exactly the supplied radius. Vertical speed
  // halves to 2.5 and changes by exactly 5 in half a second at 10 m/s².
  assert.equal(arc.interval.end, 0.5);
  const returning: IAutoMovieProjectileState = arc.at(0.5);
  assert.equal(returning.velocity.y, -2.5);
  assert.ok(nclose(returning.velocity.x + radius * arc.spin.z, 0, 5 * tolerance));

  const repeated: ICompilation = AutoMovieMotionCompiler.compile({ roots: [{
    ...drill,
    commands: [
      ...drill.commands,
      { type: "solve", source: "return", law: { type: "flightImpact", flight: 2, plane: "platform" } },
    ],
    outputs: [3],
  }] });
  assert.ok(!repeated.success);
  assert.deepEqual(repeated.errors.map((error: IAutoMovieMotionProgramError): string => error.path),
    ["roots[0].commands[3].law.flight"]);
});

test("repeated drills share immutable inputs and keep distinct support contacts", (): void => {
  function lane(platform: string): IAutoMovieMotionCall {
    return {
      type: "call", source: platform, definition: drill,
      bindings: [
        { type: "input", source: "ball", target: "ball" },
        { type: "input", source: platform, target: "platform" },
        { type: "input", source: "material", target: "material" },
      ],
    };
  }
  const shared: number[][] = [];
  const observed: IMotionBoundResources[] = [];
  const compiled: ICompilation = compileMotionProgram({
    roots: [{
      name: "practice lanes",
      parameters: [
        ...drill.parameters,
        { type: "flightPlane", name: "lift" },
      ],
      commands: [lane("platform"), lane("lift"), lane("platform")],
      outputs: [1, 0, 2],
    }],
  }, (event: IMotionTraceEvent): void => {
    if (event.type === "shared" && event.producer !== undefined) {
      shared.push([...event.execution.path, ...event.producer.path]);
      // An observer can keep and mutate the arrays before it fails. Neither
      // the next sharing witness nor either public occurrence may change.
      Reflect.set(event.execution.path, 0, 99);
      Reflect.set(event.execution.iterations, 0, 99);
      Reflect.set(event.producer.path, 0, 99);
      Reflect.set(event.producer.iterations, 0, 99);
      throw new Error("The observation sink failed after recording its sample.");
    }
    if (event.type === "retained" && event.execution.path.length === 2 &&
        event.execution.path[0] === 1 && event.resources !== undefined)
      observed.push(event.resources);
  });
  if (!compiled.success) assert.fail(compiled.errors[0]!.reason);
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const up: IAutoMovieVector3 = { ...zero, y: 1 };
  let launches: number = 0;
  let planes: number = 0;
  let bounces: number = 0;
  const ball: IAutoMovieMotionFlightLaunchBinding = {
    type: "flightLaunch", name: "ball", generation: 1,
    value: {
      get origin(): IAutoMovieVector3 {
        ++launches;
        return { ...zero, y: 17 / 8 };
      },
      radius: 1 / 8,
      velocity: { ...zero, y: -1 }, gravity: zero, scope: { start: 0, end: 3 },
    },
  };
  const surfaces: readonly IAutoMovieMotionFlightPlaneBinding[] = [
    {
      type: "flightPlane", name: "platform", generation: 1,
      value: {
        id: "floor", point: zero, normal: up,
        get velocity(): IAutoMovieVector3 {
          ++planes;
          return zero;
        },
      },
    },
    {
      type: "flightPlane", name: "lift", generation: 1,
      value: { id: "floor", point: zero, normal: up, velocity: up },
    },
  ];
  const material: IAutoMovieMotionFlightBounceBinding = {
    type: "flightBounce", name: "material", generation: 1,
    value: {
      get restitution(): number {
        ++bounces;
        return 0.5;
      },
      friction: 0, gyration: 0.4,
    },
  };
  const result: IBinding = compiled.value.bind([ball, ...surfaces, material]);
  if (!result.success) assert.fail(result.errors[0]!.reason);
  const [early, rising, late, fixed, repeated, second]: readonly IAutoMovieMotionOutput[] = result.value;
  // The exact 2 m gap closes at 2 or 1 m/s. Gravity is zero and
  // restitution halves those speeds exactly in the surface frame.
  assert.ok(early?.type === "flightImpact" && early.value.value?.time === 1);
  assert.ok(late?.type === "flightImpact" && late.value.value?.time === 2);
  assert.ok(rising?.type === "flightContinuation" && rising.value.value?.after.velocity.y === 2);
  assert.ok(fixed?.type === "flightContinuation" && fixed.value.value?.after.velocity.y === 0.5);
  assert.deepEqual(early.occurrence.path, [1, 1]);
  assert.deepEqual(late.occurrence.path, [0, 1]);
  assert.deepEqual([launches, planes, bounces], [1, 1, 2]);
  assert.deepEqual(shared, [
    [1, 0, 0, 0], [2, 0, 0, 0], [2, 1, 0, 1], [2, 2, 0, 2],
  ]);
  assert.equal(observed.length, 3);
  assert.ok(observed.every((stage: IMotionBoundResources): boolean => !stage.conservative));
  const [incoming, contact, outgoing]: readonly IMotionBoundResources[] = observed;
  assert.equal(incoming!.writes[0]?.interval?.start, 0);
  assert.equal(incoming!.writes[0]?.interval?.end, 3);
  assert.equal(contact!.writes[0]?.instant, 1);
  assert.equal(contact!.writes[0]?.interval, undefined);
  assert.equal(outgoing!.writes[0]?.interval?.start, 1);
  assert.equal(outgoing!.writes[0]?.interval?.end, 3);
  assert.ok(repeated?.type === "flightImpact" && repeated.value.value !== null);
  assert.ok(second?.type === "flightContinuation" && second.value.value !== null);
  assert.deepEqual(repeated.occurrence.path, [2, 1]);
  assert.deepEqual(repeated.occurrence.iterations, []);
  assert.deepEqual(second.occurrence.path, [2, 2]);
  late.value.value.point.y = 5;
  fixed.value.value.after.position.y = 5;
  assert.equal(repeated.value.value.point.y, 0);
  assert.equal(second.value.value.after.position.y, 1 / 8);
  const invalid: IBinding = compiled.value.bind([{
    ...ball,
    generation: 2,
    value: {
      ...ball.value, gravity: { ...zero, y: NaN }, radius: 0,
    },
  }, ...surfaces, material]);
  if (!invalid.success) assert.fail(invalid.errors[0]!.reason);
  const failed: IAutoMovieMotionOutput | undefined = invalid.value[2];
  assert.ok(failed?.type === "flightImpact" && !failed.value.success);
  assert.deepEqual(failed.value.errors.map((error: IAutoMovieMotionProgramError): string => error.path), [
    "roots[0].commands[0].definition.commands[0].law.launch",
    "roots[0].commands[0].definition.commands[0].law.launch",
  ]);
  assert.deepEqual(failed.value.errors.map((error: IAutoMovieMotionProgramError): string | undefined => error.axis), ["gravity.y", "radius"]);
  assert.equal(failed.value.errors[0]!.origin, "drop");
  assert.deepEqual(failed.value.errors[0]!.occurrence?.path, [0, 0]);
  assert.deepEqual([planes, bounces], [1, 2]);
});

test("unused stages still require matching static plane and bounce declarations", (): void => {
  const invalid: ICompilation = AutoMovieMotionCompiler.compile({ roots: [{
    ...drill, outputs: [0],
    parameters: [
      { name: "ball", type: "flightLaunch" },
      { name: "material", type: "flightPlane" },
    ],
  }] });
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map((error: IAutoMovieMotionProgramError): string => error.path), [
    "roots[0].commands[1].law.plane", "roots[0].commands[2].law.bounce",
  ]);
});

test("a wrong material category is known before any live launch or plane read", (): void => {
  const compiled: ICompilation = AutoMovieMotionCompiler.compile({ roots: [drill] });
  if (!compiled.success) assert.fail(compiled.errors[0]!.reason);
  const result: IBinding = compiled.value.bind([
    {
      type: "flightLaunch", name: "ball", generation: 0,
      get value(): never { throw new Error("Unexpected release read."); },
    },
    {
      type: "flightPlane", name: "platform", generation: 0,
      get value(): never { throw new Error("Unexpected support read."); },
    },
    {
      type: "flightPlane", name: "material", generation: 0,
      get value(): never { throw new Error("Unexpected response read."); },
    },
  ]);
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error: IAutoMovieMotionProgramError): string => error.path), ["roots[0].commands[2].law.bounce"]);
});

test("a refused launch reaches dependent outputs without observing their bindings", (): void => {
  const compiled: ICompilation = AutoMovieMotionCompiler.compile({ roots: [{ ...drill, outputs: [0, 1, 2] }] });
  if (!compiled.success) assert.fail(compiled.errors[0]!.reason);
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const launch: IAutoMovieMotionFlightLaunchBinding = {
    type: "flightLaunch", name: "ball", generation: 1,
    value: {
      origin: zero, velocity: zero, gravity: zero, radius: 0,
      scope: { start: 1, end: 0 },
    },
  };
  const result: IBinding = compiled.value.bind([
    launch,
    {
      type: "flightPlane", name: "platform",
      get generation(): never { throw new Error("Unexpected plane revision."); },
      get value(): never { throw new Error("Unexpected plane."); },
    },
    {
      type: "flightBounce", name: "material",
      get generation(): never { throw new Error("Unexpected material revision."); },
      get value(): never { throw new Error("Unexpected material."); },
    },
  ]);
  if (!result.success) assert.fail(result.errors[0]!.reason);
  const [release, hit, continuation]: readonly IAutoMovieMotionOutput[] = result.value;
  assert.ok(release?.type === "flightLaunch" && !release.value.success);
  assert.ok(hit?.type === "flightImpact" && !hit.value.success);
  assert.ok(continuation?.type === "flightContinuation" && !continuation.value.success);
  assert.deepEqual(release.value.errors.map((error: IAutoMovieMotionProgramError): string | undefined => error.axis), ["radius", "scope.end"]);
  assert.equal(hit.value.errors, release.value.errors);
  assert.equal(continuation.value.errors, release.value.errors);
  assert.deepEqual(continuation.occurrence.path, [2]);
  assert.deepEqual(continuation.value.errors[0]!.occurrence?.path, [0]);
  assert.ok(compiled.value.bind([launch]).success);
  const missing: IBinding = compiled.value.bind([{
    ...launch, generation: 2,
    value: { ...launch.value, radius: 1 / 8, scope: { start: 0, end: 1 } },
  }]);
  assert.ok(!missing.success);
  assert.deepEqual(missing.errors.map((error: IAutoMovieMotionProgramError): string => error.path), ["roots[0].commands[1].law.plane"]);
});

test("a derived contact diagnostic locates the authored plane reference", (): void => {
  const compiled: ICompilation = AutoMovieMotionCompiler.compile({ roots: [drill] });
  if (!compiled.success) assert.fail(compiled.errors[0]!.reason);
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const start: number = 2 ** 20;
  const result: IBinding = compiled.value.bind([
    {
      type: "flightLaunch", name: "ball", generation: 1,
      value: {
        origin: { ...zero, y: 9 / 8 - 2 ** -35 },
        velocity: { ...zero, y: -1 }, gravity: zero, radius: 1 / 8,
        scope: { start, end: start + 1 },
      },
    },
    {
      type: "flightPlane", name: "platform", generation: 1,
      value: { id: "court", point: zero, normal: { ...zero, y: 1 }, velocity: zero },
    },
  ]);
  if (!result.success) assert.fail(result.errors[0]!.reason);
  const [impact, bounce]: readonly IAutoMovieMotionOutput[] = result.value;
  assert.ok(impact?.type === "flightImpact" && !impact.value.success);
  assert.ok(bounce?.type === "flightContinuation" && !bounce.value.success);
  assert.equal(impact.value.errors[0]!.axis, "contact.time");
  assert.equal(impact.value.errors[0]!.path, "roots[0].commands[1].law.plane");
  assert.equal(bounce.value.errors, impact.value.errors);
});

test("binds only the requested arc and invalidates only changed ball dependencies", (): void => {
  let releases: number = 0;
  let queries: number = 0;
  let impulses: number = 0;
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const launch: IAutoMovieMotionFlightLaunchBinding = {
    type: "flightLaunch", name: "ball", generation: 0,
    value: {
      get origin(): IAutoMovieVector3 {
        ++releases;
        return { ...zero, y: 17 / 8 };
      },
      velocity: { ...zero, y: -1 }, gravity: zero, radius: 1 / 8,
      scope: { start: 4, end: 7 },
    },
  };
  let speed: number = 1;
  const plane: IAutoMovieMotionFlightPlaneBinding = {
    type: "flightPlane", name: "platform", generation: 0,
    value: {
      id: "practice-floor", point: zero, normal: { ...zero, y: 1 },
      get velocity(): IAutoMovieVector3 {
        ++queries;
        return { ...zero, y: speed };
      },
    },
  };
  const material: IAutoMovieMotionFlightBounceBinding = {
    type: "flightBounce", name: "material", generation: 0,
    value: {
      get restitution(): number {
        ++impulses;
        return 0.5;
      },
      friction: 0, gyration: 2 / 3,
    },
  };

  const free: ICompilation = AutoMovieMotionCompiler.compile({ roots: [{ ...drill, outputs: [0] }] });
  if (!free.success) assert.fail(free.errors[0]!.reason);
  const only: IBinding = free.value.bind([launch]);
  if (!only.success) assert.fail(only.errors[0]!.reason);
  assert.equal(only.value[0]?.type, "flightLaunch");
  assert.deepEqual([releases, queries, impulses], [1, 0, 0]);

  const compiled: ICompilation = AutoMovieMotionCompiler.compile({ roots: [drill] });
  if (!compiled.success) assert.fail(compiled.errors[0]!.reason);
  const plan: IAutoMovieMotionPlan = compiled.value;
  const first: IBinding = plan.bind([launch, plane, material]);
  if (!first.success) assert.fail(first.errors[0]!.reason);
  const [hit, arc]: readonly IAutoMovieMotionOutput[] = first.value;
  // An exact 2 m gap and relative speeds 2 then 1 give integer contact
  // seconds. With zero gravity the half-speed rebounds are exact too.
  assert.ok(hit?.type === "flightImpact" && hit.value.value !== null);
  assert.equal(hit.value.value.time, 5);
  assert.ok(arc?.type === "flightContinuation" && arc.value.value !== null);
  assert.equal(arc.value.value.after.velocity.y, 2);
  hit.value.value.before.position.y = -1;
  arc.value.value.after.velocity.y = -1;
  const again: IBinding = plan.bind([launch, plane, material]);
  if (!again.success) assert.fail(again.errors[0]!.reason);
  const [sameHit, sameArc]: readonly IAutoMovieMotionOutput[] = again.value;
  assert.ok(sameHit?.type === "flightImpact" && sameHit.value.value?.before.position.y === 9 / 8);
  assert.ok(sameArc?.type === "flightContinuation" && sameArc.value.value?.after.velocity.y === 2);
  assert.deepEqual([releases, queries, impulses], [2, 1, 1]);

  const invalid: IBinding = plan.bind([launch, plane, {
    ...material, generation: 1,
    value: { restitution: -1, friction: -1, gyration: 0 },
  }]);
  if (!invalid.success) assert.fail(invalid.errors[0]!.reason);
  const [contact, rebound]: readonly IAutoMovieMotionOutput[] = invalid.value;
  assert.ok(contact?.type === "flightImpact" && contact.value.success && contact.value.value?.time === 5);
  assert.ok(rebound?.type === "flightContinuation" && !rebound.value.success);
  assert.deepEqual(rebound.value.errors.map((error: IAutoMovieMotionProgramError): string | undefined => error.source?.axis), ["restitution", "friction", "gyration"]);
  assert.equal(rebound.value.errors[0]!.origin, "rebound");
  assert.equal(rebound.value.errors[0]!.path, "roots[0].commands[2].law.bounce");
  const unavailable: IAutoMovieMotionFlightBounceBinding = {
    ...material,
    generation: NaN,
    get value(): never {
      throw new Error("A missing contact or invalid revision cannot demand the material.");
    },
  };
  const badRevision: IBinding = plan.bind([launch, plane, unavailable]);
  assert.ok(!badRevision.success);
  assert.equal(badRevision.errors[0]!.path, "roots[0].commands[2].law.bounce");
  assert.equal(badRevision.errors[0]!.axis, "generation");
  assert.ok(plan.bind([launch, plane, material]).success);
  assert.deepEqual([releases, queries, impulses], [2, 1, 1]);

  speed = 0;
  const changed: IBinding = plan.bind([launch, { ...plane, generation: 1 }, material]);
  if (!changed.success) assert.fail(changed.errors[0]!.reason);
  const [later, slower]: readonly IAutoMovieMotionOutput[] = changed.value;
  assert.ok(later?.type === "flightImpact" && later.value.value?.time === 6);
  assert.ok(slower?.type === "flightContinuation" && slower.value.value !== null);
  for (const time of [7, 6, 6.5, 6, 7]) {
    assert.equal(slower.value.value.at(time).velocity.y, 0.5);
    assert.equal(arc.value.value.at(time).velocity.y, 2);
  }
  assert.deepEqual([releases, queries, impulses], [2, 2, 2]);

  speed = -1;
  const missed: IBinding = plan.bind([launch, { ...plane, generation: 2 }]);
  if (!missed.success) assert.fail(missed.errors[0]!.reason);
  const [noHit, noBounce]: readonly IAutoMovieMotionOutput[] = missed.value;
  assert.ok(noHit?.type === "flightImpact" && noHit.value.success && noHit.value.value === null);
  assert.ok(noBounce?.type === "flightContinuation" && noBounce.value.success && noBounce.value.value === null);
  assert.ok(plan.bind([launch, { ...plane, generation: 2 }, unavailable]).success);
  assert.ok(plan.bind([launch, { ...plane, generation: 2 }, {
    type: "flightBounce", name: "material",
    get generation(): never { throw new Error("A miss cannot demand a material revision."); },
    get value(): never { throw new Error("A miss cannot demand a material."); },
  }]).success);
  assert.deepEqual([releases, queries, impulses], [2, 3, 2]);
});

test("a new launch revision or a replacement payload invalidates both dependent stages", (): void => {
  const compiled: ICompilation = AutoMovieMotionCompiler.compile({ roots: [drill] });
  if (!compiled.success) assert.fail(compiled.errors[0]!.reason);
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let height: number = 1;
  let reads: number = 0;
  function release(): IAutoMovieMotionFlightLaunchBinding["value"] {
    return {
      get origin(): IAutoMovieVector3 {
        ++reads;
        return { ...zero, y: height + 1 / 8 };
      },
      velocity: { ...zero, y: -1 }, gravity: zero, radius: 1 / 8,
      scope: { start: 2, end: 6 },
    };
  }
  const initial: IAutoMovieMotionFlightLaunchBinding["value"] = release();
  const plane: IAutoMovieMotionFlightPlaneBinding = {
    name: "platform", type: "flightPlane", generation: 0,
    value: { id: "floor", point: zero, normal: { ...zero, y: 1 }, velocity: zero },
  };
  const material: IAutoMovieMotionFlightBounceBinding = {
    name: "material", type: "flightBounce", generation: 0,
    value: { restitution: 1, friction: 0, gyration: 0.4 },
  };
  for (const [generation, clearance] of [[0, 1], [1, 2], [1, 3]] as const) {
    height = clearance;
    const ball: IAutoMovieMotionFlightLaunchBinding = {
      name: "ball", type: "flightLaunch", generation,
      value: clearance === 3 ? release() : initial,
    };
    const result: IBinding = compiled.value.bind([ball, plane, material]);
    if (!result.success) assert.fail(result.errors[0]!.reason);
    const [hit, arc]: readonly IAutoMovieMotionOutput[] = result.value;
    // No acceleration and unit speed both ways give integer travel
    // seconds. Adding the dyadic 1/8 m radius is exact at these heights.
    assert.ok(hit?.type === "flightImpact" && hit.value.value?.time === 2 + clearance);
    assert.ok(arc?.type === "flightContinuation" && arc.value.value?.interval.start === 2 + clearance);
    assert.equal(arc.value.value.at(6).position.y, 4 - clearance + 1 / 8);
    assert.equal(reads, clearance);
  }
});
