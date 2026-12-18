import {
  type AutoMovieArchetype,
  type AutoMovieArchetypeEquine,
  AutoMovieArchetypeCart,
  AutoMovieArchetypeHorse,
} from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import {
  AutoMovieCoreEntity,
  AutoMovieCoreMotionTrajectoryPlanner,
  AutoMovieCorePerformance,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieActionCall,
  IAutoMovieActionSynthesizer,
  IAutoMovieActorContext,
  IAutoMovieBeatEndState,
  IAutoMovieEntity,
  IAutoMovieMotion,
  IAutoMoviePose,
  IAutoMovieMotionBinding,
  IAutoMovieMotionFlightPlaneBinding,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionCall,
  IAutoMovieMotionSecondsInput,
  IAutoMovieMotionTransformTrack,
  IAutoMovieMotionGround,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionDraftCartBinding,
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedMoved,
  IAutoMovieMotionLeggedSupportBinding,
  IAutoMovieMotionLeggedTimingBinding,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { placeLeggedMove } from "../../nonhuman-locomotion/legged-motion/placeLeggedMove";
import { planFootfalls } from "../../nonhuman-locomotion/legged-motion/planFootfalls";
import { prepareLeggedTableReading } from "../../nonhuman-locomotion/leggedTable-operations/prepareLeggedTableReading";
import { validateLeggedPreparation } from "../../nonhuman-locomotion/validateLeggedPreparation";
import { EQUINE_GAIT_TABLE } from "../../quadruped-gait/EQUINE_GAIT_TABLE";
import { finishAnimalDraft } from "../../animal-leading/finishAnimalDraft";
import { vehicleEntities } from "../../test/motions/vehicleEntities";
import { requireArchetypeFixture } from "../../test/requireArchetypeFixture";
import { AutoMovieMotionCompiler } from "../../../compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionFactory } from "../../../compiler/AutoMovieMotionFactory";
import { bindMotionEntity } from "../bindMotionEntity";
import type { IMotionRun } from "../IMotionRun";
import type { IMotionPoseProjection } from "../IMotionPoseProjection";
import { compileMotionProgram } from "../compileMotionProgram";
import type { IMotionShared } from "../trace/IMotionShared";
import type { IMotionTraceEvent } from "../trace/IMotionTraceEvent";
import type { ILeggedSupportGeneration } from "./ILeggedSupportGeneration";
import type { ILeggedTimingGeneration } from "./ILeggedTimingGeneration";
import type { ILeggedTransport } from "./ILeggedTransport";
import { bindLeggedSupport } from "./bindLeggedSupport";
import { compileLeggedTransport } from "./compileLeggedTransport";
import { prepareLeggedTransportBinding } from "./prepareLeggedTransportBinding";

/** Run the direct law independently of the compiled timing reader. */
function move(
  props: IAutoMovieMotionLegged.IMove<string, string, string, string>,
): IAutoMovieMotionLegged.IMoveResult {
  const reading = prepareLeggedTableReading(props);
  const planned = planFootfalls(props, reading);
  return validateLeggedPreparation(
    placeLeggedMove(props, props, reading, planned),
    ({ plan, footfalls }): IAutoMovieMotionLeggedMoved => ({ plan, footfalls }),
    "move",
    props.entity.id,
  );
}

/** A saddled horse at a steady walk, with its hind hip measured in rest pose. */
function horseWalk(): IAutoMovieMotionLegged.IMove<string, string, string, string> {
  const horse: AutoMovieArchetype<AutoMovieArchetypeEquine.Affordance, AutoMovieArchetypeEquine.Dimension> = requireArchetypeFixture(
    AutoMovieArchetypeHorse.create({ tack: "both" }, 91),
  );
  const { entity } = horse;
  assert.ok(entity);
  const prepared: IAutoMovieEntity.IPrepared<string> =
    AutoMovieCoreEntity.prepare(entity);
  const rest: IAutoMovieEntity.IPosed<string> = prepared.pose({
    root: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieCoreQuaternion.identity(),
    },
    links: {},
    travels: {},
  });
  const route: IAutoMovieMotionTrajectory.IResult = AutoMovieCoreMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 6 }],
    cruise: 1.5,
    startSpeed: 1.5,
    endSpeed: 1.5,
  });
  if (!route.success) assert.fail(route.errors[0]!.reason);
  return {
    entity,
    table: EQUINE_GAIT_TABLE,
    body: {
      withers: horse.dimensions.withersHeight!,
      hip: rest.links.leftHindFemur!.position.y,
      mass: horse.properties.mass,
    },
    trajectory: route.value,
  };
}

test("a new support carries the rider without rescheduling the walk", (): void => {
  const { entity, ...timing }: ReturnType<typeof horseWalk> = horseWalk();
  const prepared: IAutoMovieEntity.IPrepared = AutoMovieCoreEntity.prepare(entity);
  // Count the tempo input at the scheduling boundary, keeping its value fixed.
  let reads: number = 0;
  const walk: IAutoMovieMotionLeggedTimingBinding = {
    type: "leggedTiming",
    name: "horse",
    generation: 1,
    value: {
      ...timing,
      get seed(): undefined {
        ++reads;
        return undefined;
      },
    },
  };
  const bound: ILeggedTimingGeneration = prepareLeggedTransportBinding(walk);
  const scheduled: IAutoMovieMotionLegged.IPlanResult = bound.reader.footfalls();
  if (!scheduled.success) assert.fail(scheduled.errors[0]!.reason);
  const count: number = reads;
  assert.ok(count > 0);
  const first: IAutoMovieMotionLegged.IStance[] = scheduled.value.stances.filter(
    (stance: IAutoMovieMotionLegged.IStance): boolean => stance.stride === 0,
  );
  assert.deepEqual(first.map((stance: IAutoMovieMotionLegged.IStance): string => stance.effector), [
    "rightHind", "rightFore", "leftHind", "leftFore",
  ]);
  const stride: IAutoMovieMotionLegged.IStride = scheduled.value.strides[0]!;
  for (const [i, stance] of first.entries())
    assert.ok(nclose(stance.start, stride.start + (i + 1) * (stride.end - stride.start) / 4));

  let heights: number = 0;
  let elevation: number = 0;
  const zero: IAutoMovieMotionLeggedSupportBinding = {
    type: "leggedSupport",
    name: "saddle",
    generation: 1,
    value: {
      entity,
      ground: {
        height: (): number => {
          ++heights;
          return elevation;
        },
      },
    },
  };
  const initial: ILeggedSupportGeneration = bindLeggedSupport(bound, zero);
  const level: IAutoMovieMotionLegged.IMoveResult = initial.result;
  if (!level.success) assert.fail(level.errors[0]!.reason);
  const fitted: number = heights;
  assert.ok(fitted > 0);
  const repeated: ILeggedTimingGeneration = prepareLeggedTransportBinding({ ...walk }, bound);
  elevation = 0.05;
  const refreshed: IAutoMovieMotionLegged.IMoveResult = bindLeggedSupport(repeated, { ...zero }, initial).result;
  if (!refreshed.success) assert.fail(refreshed.errors[0]!.reason);
  assert.ok(heights > fitted);
  assert.ok(nclose(
    refreshed.value.plan.pose(2).root.position.y - level.value.plan.pose(2).root.position.y,
    elevation,
  ));
  elevation = 0;
  const seat: (seconds: number) => IAutoMovieRigidTransform = AutoMovieCoreEntity.prepareReader(level.value.plan).site("seat");
  const original: IAutoMovieRigidTransform = seat(2);
  const ground: IAutoMovieMotionGround = { height: (): number => 0.1 };
  const higher: IAutoMovieMotionLeggedSupportBinding = {
    ...zero, generation: 2, value: { entity, ground },
  };
  const raised: IAutoMovieMotionLegged.IMoveResult = bindLeggedSupport(bound, higher, initial).result;
  if (!raised.success) assert.fail(raised.errors[0]!.reason);
  const full: IAutoMovieMotionLegged.IMoveResult = move({ ...timing, entity, ground });
  if (!full.success) assert.fail(full.errors[0]!.reason);
  const moved: (seconds: number) => IAutoMovieRigidTransform = AutoMovieCoreEntity.prepareReader(raised.value.plan).site("seat");
  for (const time of [2, 0, 4, 1, 2]) {
    const carried: IAutoMovieRigidTransform = moved(time);
    assertReplay(carried, prepared.pose(full.value.plan.pose(time)).sites.seat);
    const before: IAutoMovieRigidTransform = seat(time);
    assert.ok(nclose(carried.position.y - before.position.y, 0.1));
    assertReplay(carried.rotation, before.rotation);
  }
  assertReplay(seat(2), original);
  assert.equal(reads, count);

  const refusedSupport: IAutoMovieMotionLegged.IMoveResult = bound.reader.move({
    entity,
    ground: {
      height: (): number => 0,
      normal: (): IAutoMovieVector3 => ({ x: 0, y: -1, z: 0 }),
    },
  });
  assert.equal(refusedSupport.success, false);
  assert.equal(refusedSupport.errors[0]!.axis, "ground.normal");
  assertReplay(seat(2), original);
  assertReplay(moved(2), prepared.pose(full.value.plan.pose(2)).sites.seat);

  // Replacing a support object under the same revision still needs a fit.
  const replaced: ILeggedSupportGeneration = bindLeggedSupport(bound, { ...higher, generation: 1 }, initial);
  if (!replaced.result.success) assert.fail(replaced.result.errors[0]!.reason);
  assertReplay(
    AutoMovieCoreEntity.prepareReader(replaced.result.value.plan).site("seat")(2),
    moved(2),
  );
  const revised: ILeggedTimingGeneration = prepareLeggedTransportBinding({ ...walk, generation: 2 }, bound);
  assert.ok(reads > count);
  const before: number = heights;
  bindLeggedSupport(revised, zero, initial);
  assert.ok(heights > before);
});

test("ground admission follows the actual support read even when the proxy hides its key", (): void => {
  const { entity, ...timing }: ReturnType<typeof horseWalk> = horseWalk();
  const bound: ILeggedTimingGeneration = prepareLeggedTransportBinding({
    name: "walk", type: "leggedTiming", generation: 1, value: timing,
  });
  type Support = IAutoMovieMotionLeggedSupportBinding["value"];
  const events: string[] = [];
  let elevation: number = 0;
  const value: Support = new Proxy<Support>({
    entity,
    get ground(): IAutoMovieMotionGround {
      assert.equal(this, value);
      return { height: (): number => elevation };
    },
  }, {
    get(target: Support, key: string | symbol, receiver: unknown): unknown {
      events.push(String(key));
      return Reflect.get(target, key, receiver);
    },
    has(target: Support, key: string | symbol): boolean {
      events.push("has " + String(key));
      return key !== "ground" && Reflect.has(target, key);
    },
  });
  const binding: IAutoMovieMotionLeggedSupportBinding = {
    name: "horse", type: "leggedSupport", generation: 1, value,
  };
  const reference: IAutoMovieMotionLegged.IMoveResult = bound.reader.move(value);
  assert.ok(reference.success);
  const expected: string[] = events.splice(0);
  assert.equal(expected.filter((key: string): boolean => key === "ground").length, 1);
  const first: ILeggedSupportGeneration = bindLeggedSupport(bound, binding);
  assert.ok(first.result.success);
  assert.deepEqual(events.splice(0), expected);
  elevation = 0.1;
  const second: ILeggedSupportGeneration = bindLeggedSupport(bound, binding, first);
  assert.ok(second.result.success);
  assert.ok(nclose(second.result.value.plan.pose(2).root.position.y -
    first.result.value.plan.pose(2).root.position.y, elevation));
  assert.deepEqual(events, ["has ground", ...expected]);
  assert.equal(first.projection, undefined);
});

test("a present ground getter can change from absent to live between fits", (): void => {
  const { entity, ...timing }: ReturnType<typeof horseWalk> = horseWalk();
  const bound: ILeggedTimingGeneration = prepareLeggedTransportBinding({
    name: "walk", type: "leggedTiming", generation: 1, value: timing,
  });
  let reads: number = 0;
  const binding: IAutoMovieMotionLeggedSupportBinding = {
    name: "horse", type: "leggedSupport", generation: 1,
    value: {
      entity,
      get ground(): IAutoMovieMotionGround | undefined {
        return ++reads === 1 ? undefined : { height: (): number => 0.1 };
      },
    },
  };
  const first: ILeggedSupportGeneration = bindLeggedSupport(bound, binding);
  const next: ILeggedSupportGeneration = bindLeggedSupport(bound, binding, first);
  assert.ok(first.result.success && first.projection !== undefined);
  assert.ok(next.result.success && next.projection === undefined);
  assert.equal(reads, 2);
  assert.ok(nclose(next.result.value.plan.pose(2).root.position.y -
    first.result.value.plan.pose(2).root.position.y, 0.1));
});

test("each timing refusal keeps its own address and skips terrain", (): void => {
  const { entity, ...timing }: ReturnType<typeof horseWalk> = horseWalk();
  const invalid: typeof timing = { ...timing, body: { ...timing.body, withers: 0, hip: 0 } };
  const refused: ILeggedTransport<string, string> = compileLeggedTransport(invalid);
  assert.deepEqual(refused.footfalls(), validateLeggedPreparation(
    planFootfalls(invalid, prepareLeggedTableReading(invalid)),
    ({ value }) => value,
    "plan",
  ));
  const failed: IAutoMovieMotionLegged.IMoveResult = refused.move({
    entity,
    get ground(): never {
      return assert.fail("a timing refusal must precede terrain binding");
    },
  });
  assert.deepEqual(failed, move({ ...invalid, entity }));
  assert.equal(failed.success, false);
  assert.equal(failed.errors[0]!.axis, "body.withers");
  const broken: IAutoMovieEntity = {
    ...entity,
    get rig(): never {
      throw new Error("unavailable rig");
    },
  };
  const unavailable: IAutoMovieMotionLegged.IMoveResult = compileLeggedTransport(timing).move({
    entity: broken,
    get ground(): never {
      return assert.fail("an unavailable rig must precede terrain binding");
    },
  });
  assert.equal(unavailable.success, false);
  assert.equal(unavailable.errors[0]!.axis, "entity");
  assert.deepEqual(unavailable, move({ ...timing, entity: broken }));
});

test("a stepped support fits the original path and stature at every hoof", (): void => {
  const { entity, ...timing }: ReturnType<typeof horseWalk> = horseWalk();
  let paths: number = 0;
  let heights: number = 0;
  const bound: ILeggedTransport<string, string> = compileLeggedTransport({
    ...timing,
    get trajectory(): IAutoMovieMotionTrajectory.IPlan {
      assert.equal(++paths, 1);
      return timing.trajectory;
    },
    body: {
      ...timing.body,
      get withers(): number {
        assert.equal(++heights, 1);
        return timing.body.withers;
      },
    },
  });
  const ground: IAutoMovieMotionGround = { height: (_x: number, z: number): number => z >= 3 ? 0.1 : 0 };
  const movement: IAutoMovieMotionLegged.IMoveResult = bound.move({ entity, ground });
  const direct: IAutoMovieMotionLegged.IMoveResult = move({ ...timing, entity, ground });
  if (!movement.success) assert.fail(movement.errors[0]!.reason);
  if (!direct.success) assert.fail(direct.errors[0]!.reason);
  const rig: IAutoMovieEntity.IPrepared = AutoMovieCoreEntity.prepare(entity);
  for (const time of [2, 0, 4, 1.75, 2]) {
    const actual: IAutoMovieMotionPose<string> = movement.value.plan.pose(time);
    const expected: IAutoMovieMotionPose<string> = direct.value.plan.pose(time);
    assertReplay(actual, expected);
    assertReplay(rig.pose(actual), rig.pose(expected));
  }
  const displayed: IAutoMovieEntity.IPosed = rig.pose(movement.value.plan.pose(2));
  // The diagonal pair straddles the step during overlapping stances.
  assert.ok(nclose(displayed.effectors.rightFore!.position.y, 0.1));
  assert.ok(nclose(displayed.effectors.leftHind!.position.y, 0));
  assert.equal(paths, 1);
  assert.equal(heights, 1);
});

test("the common planner selects timing alone and commits only accepted terrain", (): void => {
  const { entity, ...timing }: ReturnType<typeof horseWalk> = horseWalk();
  const definition: IAutoMovieMotionDefinition = {
    name: "ride",
    parameters: [
      { name: "walk", type: "leggedTiming" },
      { name: "horse", type: "leggedSupport" },
    ],
    commands: [
      { type: "solve", source: "walk", law: { type: "leggedTiming", timing: "walk" } },
      { type: "solve", source: "contacts", law: { type: "leggedFootfalls", timing: 0 } },
      { type: "solve", source: "ride", law: { type: "leggedMove", timing: 0, support: "horse" } },
    ],
    outputs: [1, 2],
  };
  let schedules: number = 0;
  const clock: IAutoMovieMotionLeggedTimingBinding = {
    name: "walk", type: "leggedTiming", generation: 1,
    value: {
      ...timing,
      get trajectory(): IAutoMovieMotionTrajectory.IPlan {
        ++schedules;
        return timing.trajectory;
      },
    },
  };
  let samples: number = 0;
  const support: IAutoMovieMotionLeggedSupportBinding = {
    name: "horse", type: "leggedSupport", generation: 1,
    value: {
      get entity(): IAutoMovieEntity {
        ++samples;
        return entity;
      },
    },
  };
  const cues: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({ roots: [{ ...definition, outputs: [1] }] });
  if (!cues.success) assert.fail(cues.errors[0]!.reason);
  const alone: ReturnType<IAutoMovieMotionPlan["bind"]> = cues.value.bind([clock, {
    ...support,
    get value(): never {
      return assert.fail("the clock cannot need an unselected horse rig or terrain");
    },
  }]);
  if (!alone.success) assert.fail(alone.errors[0]!.reason);
  assert.deepEqual(alone.value.map((output: IAutoMovieMotionOutput): string => output.type), ["leggedFootfalls"]);
  assert.equal(samples, 0);
  assert.equal(schedules, 1);

  const shares: IMotionShared[] = [];
  const both: ReturnType<typeof compileMotionProgram> = compileMotionProgram(
    { roots: [definition] },
    (event: IMotionTraceEvent): void => {
      if (event.type === "shared") shares.push(event);
    },
  );
  if (!both.success) assert.fail(both.errors[0]!.reason);
  const plan: IAutoMovieMotionPlan = both.value;
  const original: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([clock, support]);
  if (!original.success) assert.fail(original.errors[0]!.reason);
  assert.equal(schedules, 2);
  assert.ok(samples > 0);
  const [footfalls, movement]: readonly IAutoMovieMotionOutput[] = original.value;
  assert.ok(footfalls?.type === "leggedFootfalls" && footfalls.value.success);
  assert.ok(movement?.type === "leggedMove" && movement.value.success);
  assertReplay(movement.value.value.footfalls.stances, footfalls.value.value.stances);
  const first: IAutoMovieMotionLegged.IStance = footfalls.value.value.stances[0]!;
  assert.equal(Reflect.set(first, "start", -1), false);
  assert.equal(Reflect.set(movement.value.value.plan, "end", -1), false);
  assert.equal(Object.isFrozen(entity), false);
  assert.equal(Object.isFrozen(timing.body), false);
  const before: IAutoMovieMotionPose<string> = movement.value.value.plan.pose(2);
  const invalid: IAutoMovieMotionLeggedSupportBinding = {
    ...support, generation: 2,
    value: { entity, ground: { height: (): number => 0, normal: (): IAutoMovieVector3 => ({ x: 0, y: -1, z: 0 }) } },
  };
  const failed: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([clock, invalid]);
  if (!failed.success) assert.fail(failed.errors[0]!.reason);
  const refusal: IAutoMovieMotionOutput | undefined = failed.value[1];
  assert.ok(refusal?.type === "leggedMove" && !refusal.value.success);
  assert.equal(refusal.value.errors[0]!.axis, "ground.normal");
  const after: number = samples;
  const retry: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([clock, support]);
  if (!retry.success) assert.fail(retry.errors[0]!.reason);
  assert.equal(samples, after);
  const raised: IAutoMovieMotionLeggedSupportBinding = {
    ...support, generation: 3, value: { entity, ground: { height: (): number => 0.1 } },
  };
  const changed: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([clock, raised]);
  if (!changed.success) assert.fail(changed.errors[0]!.reason);
  const lifted: IAutoMovieMotionOutput | undefined = changed.value[1];
  assert.ok(lifted?.type === "leggedMove" && lifted.value.success);
  assert.ok(nclose(lifted.value.value.plan.pose(2).root.position.y - before.root.position.y, 0.1));
  assertReplay(movement.value.value.plan.pose(2), before);
  assert.equal(schedules, 2);

  // The refused fit can read the clock but cannot replace the settled ride.
  // Only the retry should find both generations in the accepted history.
  assert.deepEqual(shares.map((share: IMotionShared): readonly number[] => [
    share.generation, share.slot, ...share.versions,
  ]), [[2, 0, 1], [3, 0, 1], [3, 2, 1, 1], [4, 0, 1]]);
  const retried: IAutoMovieMotionOutput | undefined = retry.value[1];
  assert.ok(retried?.type === "leggedMove");
  assert.equal(retried.value, movement.value);
  assert.notEqual(lifted.value, movement.value);
  // Run the empty-history controls after the read-count checks. Each one
  // consumes the same binding objects without carrying over any generation.
  for (const [input, retained] of [
    [support, original], [invalid, failed], [support, retry], [raised, changed],
  ] as const) {
    const fresh: ReturnType<typeof AutoMovieMotionCompiler.compile> =
      AutoMovieMotionCompiler.compile({ roots: [definition] });
    if (!fresh.success) assert.fail(fresh.errors[0]!.reason);
    const cold: ReturnType<IAutoMovieMotionPlan["bind"]> = fresh.value.bind([clock, input]);
    if (!cold.success) assert.fail(cold.errors[0]!.reason);
    assert.equal(cold.value.length, 2);
    assert.equal(retained.value.length, 2);
    const [steps, ride]: readonly IAutoMovieMotionOutput[] = retained.value;
    const [control, reference]: readonly IAutoMovieMotionOutput[] = cold.value;
    assert.ok(steps?.type === "leggedFootfalls" && steps.value.success);
    assert.ok(control?.type === "leggedFootfalls" && control.value.success);
    assert.ok(ride?.type === "leggedMove" && reference?.type === "leggedMove");
    assert.deepEqual(steps.occurrence, control.occurrence);
    assert.deepEqual(ride.occurrence, reference.occurrence);
    assertReplay(steps.value.warnings, control.value.warnings);
    assertReplay(ride.value.warnings, reference.value.warnings);
    assertReplay(steps.value.value.stances, control.value.value.stances);
    assertReplay(steps.value.value.instants, control.value.value.instants);
    if (!ride.value.success || !reference.value.success) {
      assert.ok(!ride.value.success && !reference.value.success);
      assertReplay(ride.value.errors, reference.value.errors);
      continue;
    }
    const actual: IAutoMovieMotionLeggedMoved = ride.value.value;
    const expected: IAutoMovieMotionLeggedMoved = reference.value.value;
    assert.notEqual(actual.plan, expected.plan);
    assert.equal(actual.plan.entity, entity);
    assert.equal(expected.plan.entity, entity);
    assertReplay(actual.footfalls.stances, expected.footfalls.stances);
    assertReplay(actual.plan.instants, expected.plan.instants);
    const stride: IAutoMovieMotionLegged.IPlan["cycle"] = actual.footfalls.cycle;
    const baseline: IAutoMovieMotionLegged.IPlan["cycle"] = expected.footfalls.cycle;
    for (const time of [2, expected.plan.start, expected.plan.end, first.start, 1, 2]) {
      assertReplay(actual.plan.pose(time), expected.plan.pose(time));
      assert.ok(Object.is(stride.count(time), baseline.count(time)));
      assert.ok(Object.is(stride.phase(time), baseline.phase(time)));
      assertReplay(stride.footfalls(time), baseline.footfalls(time));
    }
  }
});

/** Identical operations on identical inputs must replay every data leaf,
 * including signed zero. The numerical ground and timing oracles are separate. */
function assertReplay(actual: unknown, expected: unknown, path: string = "ride"): void {
  if (Object.is(actual, expected)) return;
  if (typeof expected === "number")
    assert.fail(`${path} must replay the exact numeric result (${actual} vs ${expected})`);
  assert.ok(typeof actual === "object" && actual !== null, path);
  assert.ok(typeof expected === "object" && expected !== null, path);
  assert.equal(Array.isArray(actual), Array.isArray(expected), path);
  if (Array.isArray(actual) && Array.isArray(expected))
    assert.equal(actual.length, expected.length, path);
  const keys: string[] = Object.keys(expected);
  assert.deepEqual(Object.keys(actual), keys, path);
  for (const key of keys)
    assertReplay(Reflect.get(actual, key), Reflect.get(expected, key), `${path}.${key}`);
}

test("two windows read only their own reached movement and refit only the edited support", (): void => {
  const { entity, ...timing }: ReturnType<typeof horseWalk> = horseWalk();
  const view: IAutoMovieMotionDefinition = {
    name: "seat",
    parameters: [
      { name: "mount", type: "leggedMove" }, { name: "start", type: "seconds" }, { name: "end", type: "seconds" },
    ],
    commands: [
      { type: "receive", kind: "leggedMove", input: "mount", source: "ride" },
      { type: "capture", movement: 0, instant: "start", start: "start", end: "end", source: "seat",
        channel: { type: "transform", name: "pose", entity: "mount", fromFrame: "body", toFrame: "world" } },
    ],
    outputs: [1],
  };
  function child(slot: number, from: string, to: string): IAutoMovieMotionCall {
    return {
      type: "call", source: "observe", definition: view,
      bindings: [
        { type: "slot", slot, target: "mount" },
        { type: "input", source: from, target: "start" },
        { type: "input", source: to, target: "end" },
      ],
    };
  }
  const pair: IAutoMovieMotionDefinition = {
    name: "pair",
    parameters: [
      { type: "leggedTiming", name: "walk" }, { type: "leggedSupport", name: "first" },
      { type: "leggedSupport", name: "second" }, { type: "seconds", name: "a" },
      { type: "seconds", name: "b" }, { type: "seconds", name: "c" },
    ],
    commands: [
      { type: "solve", source: "walk", law: { type: "leggedTiming", timing: "walk" } },
      { type: "solve", source: "first", law: { type: "leggedMove", timing: 0, support: "first" } },
      { type: "solve", source: "second", law: { type: "leggedMove", timing: 0, support: "second" } },
      child(2, "b", "c"), child(1, "a", "b"),
    ],
    outputs: [3, 4],
  };
  const invalid: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({
    roots: [view, { ...pair, commands: [...pair.commands, child(0, "b", "c"), child(6, "a", "b")] }],
  });
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map(({ path }) => path), [
    "roots[0].parameters[0].type", "roots[1].commands[5].bindings[0].slot", "roots[1].commands[6].bindings[0].slot",
  ]);
  let schedules: number = 0;
  let firstFits: number = 0;
  let secondFits: number = 0;
  let elevation: number = 0;
  const walk: IAutoMovieMotionLeggedTimingBinding = {
    type: "leggedTiming", name: "walk", generation: 1,
    value: { ...timing, get trajectory(): IAutoMovieMotionTrajectory.IPlan { ++schedules; return timing.trajectory; } },
  };
  const first: IAutoMovieMotionLeggedSupportBinding = {
    type: "leggedSupport", name: "first", generation: 1,
    value: { get entity(): IAutoMovieEntity { ++firstFits; return entity; } },
  };
  const other: IAutoMovieMotionLeggedSupportBinding = {
    type: "leggedSupport", name: "second", generation: 1,
    value: { get entity(): IAutoMovieEntity { ++secondFits; return entity; } },
  };
  const window: readonly IAutoMovieMotionSecondsInput[] = [
    { type: "seconds", name: "a", value: 0 }, { type: "seconds", name: "b", value: 1 },
    { type: "seconds", name: "c", value: 3 },
  ];
  const single: ReturnType<typeof AutoMovieMotionCompiler.compile> =
    AutoMovieMotionCompiler.compile({ roots: [{ ...pair, outputs: [4] }] });
  if (!single.success) assert.fail(single.errors[0]!.reason);
  assert.deepEqual([schedules, firstFits, secondFits], [0, 0, 0]);
  assert.ok(single.value.bind([walk, first, ...window.slice(0, 2)]).success);
  assert.equal(schedules, 1);
  assert.equal(secondFits, 0);
  const perFit: number = firstFits;
  assert.ok(perFit > 0);
  const writes: Map<number, number> = new Map();
  const reads: number[] = [];
  const both: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [pair] },
    (event: IMotionTraceEvent): void => {
      if (event.type !== "retained" || event.resources === undefined || event.generation !== 1) return;
      if (event.execution.path.length === 1) writes.set(event.slot, event.resources.writes[0]!.identity);
      else if (event.slot === 0) reads.push(event.resources.reads[0]!.identity);
    });
  if (!both.success) assert.fail(both.errors[0]!.reason);
  const plan: IAutoMovieMotionPlan = both.value;
  function read(support: IAutoMovieMotionLeggedSupportBinding): [IAutoMovieMotionTransformTrack, IAutoMovieMotionTransformTrack] {
    const bound: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([walk, first, support, ...window]);
    if (!bound.success) assert.fail(bound.errors[0]!.reason);
    const [late, early]: readonly IAutoMovieMotionOutput[] = bound.value;
    assert.ok(late?.type === "frame" && late.value.success && early?.type === "frame" && early.value.success);
    return [late.value.value, early.value.value];
  }
  const [late, early]: ReturnType<typeof read> = read(other);
  assert.deepEqual(reads, [writes.get(2), writes.get(1)]);
  assert.notEqual(reads[0], reads[1]);
  assert.deepEqual([late.start, late.end, early.start, early.end], [1, 3, 0, 1]);
  const reference: IAutoMovieMotionLegged.IMoveResult = move({ entity, ...timing });
  if (!reference.success) assert.fail(reference.errors[0]!.reason);
  assertReplay(late.at(2), reference.value.plan.pose(1).root);
  assertReplay(early.at(0), reference.value.plan.pose(0).root);
  const [again, retained]: ReturnType<typeof read> = read(other);
  assert.equal(again.at, late.at);
  assert.equal(retained.at, early.at);
  assert.deepEqual([schedules, firstFits, secondFits], [2, 2 * perFit, perFit]);
  const live: IAutoMovieMotionLeggedSupportBinding = {
    ...other, generation: 2, value: { entity, ground: { height: (): number => elevation } },
  };
  const [level, stable]: ReturnType<typeof read> = read(live);
  elevation = 0.1;
  const [lifted, still]: ReturnType<typeof read> = read(live);
  assert.equal(stable.at, early.at);
  assert.equal(still.at, early.at);
  assert.ok(nclose(lifted.at(1).position.y - level.at(1).position.y, 0.1));
  assert.deepEqual([schedules, firstFits], [2, 2 * perFit]);
});

test("tow uses only the carriage for a neck hitch and keeps the displayed limbs and tail", (): void => {
  const { entity: horse, ...timing }: ReturnType<typeof horseWalk> = horseWalk();
  const hitch: (typeof horse.sites)[number] | undefined = horse.sites.find(
    (site: (typeof horse.sites)[number]): boolean => site.id === "hitch",
  );
  assert.ok(hitch);
  const entity: IAutoMovieEntity = {
    ...horse,
    sites: horse.sites.map((site: (typeof horse.sites)[number]): (typeof horse.sites)[number] =>
      site === hitch ? { ...site, link: "neck" } : site),
  };
  const gait: ILeggedTimingGeneration = prepareLeggedTransportBinding({
    type: "leggedTiming", name: "walk", generation: 1, value: timing,
  });
  const support: IAutoMovieMotionLeggedSupportBinding = {
    type: "leggedSupport", name: "horse", generation: 1, value: { entity, neck: "neck", tail: "tail" },
  };
  const movement: ILeggedSupportGeneration = bindLeggedSupport(gait, support);
  assert.ok(movement.result.success && movement.projection !== undefined);
  const plan: IAutoMovieMotionEntityPlan = movement.result.value.plan;
  const partial: IAutoMovieMotionEntityPlan["pose"] = movement.projection.pose;
  const run: Pick<IMotionRun, "demand" | "entities"> = {};
  const full: IAutoMovieMotionEntityReader = AutoMovieCoreEntity.prepareReader(plan);
  const projected: IAutoMovieMotionEntityReader = bindMotionEntity(run, plan, movement.projection)!.reader();
  for (const time of [2.125, -1, 3.8, 0, 1.125, 5, 2.125]) {
    assertReplay(projected.site("hitch")(time), full.site("hitch")(time));
    assertReplay(projected.site("seat")(time), full.site("seat")(time));
    assertReplay(projected.link("neck")(time), full.link("neck")(time));
    assertReplay(partial(time).root, plan.pose(time).root);
    assert.deepEqual(Object.keys(partial(time).links), ["neck"]);
    assert.ok(plan.pose(time).links.tailTip !== undefined);
  }
  const cart: ReturnType<typeof AutoMovieArchetypeCart.create> = AutoMovieArchetypeCart.create({ kind: "cart" }, 73);
  const model: AutoMovieArchetype<AutoMovieArchetypeCart.Affordance, AutoMovieArchetypeCart.Dimension> =
    requireArchetypeFixture(cart);
  const vehicle: IAutoMovieMotionDraftCartBinding["value"] = {
    entity: AutoMovieCoreEntity.fromModel(model),
    vehicle: requireArchetypeFixture(AutoMovieArchetypeCart.towed(model)), site: "hitch",
  };
  let poses: number = 0;
  let roots: number = 0;
  const counted: IAutoMovieMotionEntityPlan = {
    ...plan,
    root(time: number): IAutoMovieRigidTransform {
      ++roots;
      return plan.root!(time);
    },
    pose(time: number): IAutoMovieMotionPose {
      ++poses;
      return plan.pose(time);
    },
  };
  const observed: IMotionPoseProjection = { ...movement.projection, plan: counted };
  const result: ReturnType<typeof finishAnimalDraft> = finishAnimalDraft(
    support.value, { ...movement.result, value: { ...movement.result.value, plan: counted } },
    { cart: vehicle }, (owner: IAutoMovieMotionEntityPlan): IAutoMovieMotionEntityReader =>
      bindMotionEntity(run, owner, observed)!.reader(),
  );
  run.demand?.close();
  assert.ok(result.success);
  assert.equal(result.value.animal.plan, counted);
  // Only initial heading precedes its corresponding hitch observation.
  assert.equal(roots, 1);
  const reference: ReturnType<typeof finishAnimalDraft> = finishAnimalDraft(support.value, movement.result, { cart: vehicle });
  assert.ok(reference.success);
  for (const time of [3, 0, 2, 4, 1, 3])
    assertReplay(result.value.cart.pose(time), reference.value.cart.pose(time));
  // Only the projected leader increments these counters. Playback reads its
  // root afresh on all six samples, including the repeated third second.
  assert.equal(poses, 0);
  assert.equal(roots, 7);
  assertReplay(result.value.animal.plan.pose(2), plan.pose(2));
  assert.equal(poses, 1);
  for (const link of ["leftHindPastern", "tailTip"]) {
    const attached: IAutoMovieEntity = {
      ...entity,
      sites: entity.sites.map((site: (typeof entity.sites)[number]): (typeof entity.sites)[number] =>
        site.id === "hitch" ? { ...site, link } : site),
    };
    const other: ILeggedSupportGeneration = bindLeggedSupport(gait, {
      ...support, value: { ...support.value, entity: attached },
    });
    assert.ok(other.result.success && other.projection !== undefined);
    const otherPlan: IAutoMovieMotionEntityPlan = other.result.value.plan;
    let rootReads: number = 0;
    const owner: IAutoMovieMotionEntityPlan = {
      ...otherPlan,
      root(time: number): IAutoMovieRigidTransform {
        ++rootReads;
        return otherPlan.root!(time);
      },
    };
    const next: Pick<IMotionRun, "demand" | "entities"> = {};
    const dependent: IAutoMovieMotionEntityReader = bindMotionEntity(next, owner, {
      ...other.projection, plan: owner,
      pose: (): never => assert.fail("projection omits the requested joint"),
    })!.reader();
    assertReplay(dependent.site("hitch")(1.125), AutoMovieCoreEntity.prepareReader(otherPlan).site("hitch")(1.125));
    assertReplay(dependent.root(1.125), otherPlan.pose(1.125).root);
    assert.equal(rootReads, 0);
    next.demand?.close();
    assertReplay(dependent.root(1.125), otherPlan.pose(1.125).root);
    assert.equal(rootReads, 1);
  }
});

test("a leaning turn preserves the saddle, neck and exact root across nonmonotonic requests", (): void => {
  const { entity, ...timing }: ReturnType<typeof horseWalk> = horseWalk();
  const route: IAutoMovieMotionTrajectory.IResult = AutoMovieCoreMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "turn", radius: 10, angle: 45 }],
    cruise: 1.5, startSpeed: 1.5, endSpeed: 1.5,
  });
  if (!route.success) assert.fail(route.errors[0]!.reason);
  const gait: ILeggedTimingGeneration = prepareLeggedTransportBinding({
    type: "leggedTiming", name: "turn", generation: 1, value: { ...timing, trajectory: route.value },
  });
  const move: ILeggedSupportGeneration = bindLeggedSupport(gait, {
    type: "leggedSupport", name: "horse", generation: 1, value: { entity, neck: "neck", lean: true },
  });
  if (!move.result.success) assert.fail(move.result.errors[0]!.reason);
  const plan: IAutoMovieMotionEntityPlan = move.result.value.plan;
  const run: Pick<IMotionRun, "demand" | "entities"> = {};
  const projected: IAutoMovieMotionEntityReader = bindMotionEntity(run, plan, move.projection)!.reader();
  const direct: IAutoMovieMotionEntityReader = AutoMovieCoreEntity.prepareReader(plan);
  for (const time of [2.125, 0, 3.75, -1, 1, 2.125]) {
    assertReplay(projected.site("seat")(time), direct.site("seat")(time));
    assertReplay(projected.link("neck")(time), direct.link("neck")(time));
    assertReplay(projected.root(time), plan.pose(time).root);
  }
  run.demand?.close();
});

test("a cart edit reuses the animal and a missing hitch preserves both findings", (): void => {
  const { entity, ...timing }: ReturnType<typeof horseWalk> = horseWalk();
  let schedules: number = 0;
  const clock: IAutoMovieMotionLeggedTimingBinding = {
    name: "walk", type: "leggedTiming", generation: 1,
    value: {
      ...timing,
      get trajectory(): IAutoMovieMotionTrajectory.IPlan {
        ++schedules;
        return timing.trajectory;
      },
    },
  };
  const rig: IAutoMovieMotionLeggedSupportBinding = {
    name: "horse", type: "leggedSupport", generation: 1, value: { entity },
  };
  function trailer(seed: number): IAutoMovieMotionDraftCartBinding {
    const cart: AutoMovieArchetype<AutoMovieArchetypeCart.Affordance, AutoMovieArchetypeCart.Dimension> = requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind: "cart" }, seed));
    return {
      name: "cart", type: "draftCart", generation: seed,
      value: {
        entity: AutoMovieCoreEntity.fromModel(cart),
        vehicle: requireArchetypeFixture(AutoMovieArchetypeCart.towed(cart)),
        site: "hitch",
      },
    };
  }
  type DraftParameters = {
    walk: "leggedTiming";
    horse: "leggedSupport";
    cart: "draftCart";
  };
  const scope: AutoMovieMotionFactory.IScope<DraftParameters> =
    AutoMovieMotionFactory.scope("horse and cart", {
      walk: "leggedTiming", horse: "leggedSupport", cart: "draftCart",
    });
  const walk: AutoMovieMotionFactory.ISlot<"leggedTiming"> = scope.solve("walk", { type: "leggedTiming", timing: "walk" });
  const movement: AutoMovieMotionFactory.ISlot<"leggedMove"> = scope.solve("ride", {
    type: "leggedMove", timing: walk, support: "horse",
  });
  const tow: AutoMovieMotionFactory.ISlot<"animalDraft"> = scope.solve("tow", { type: "animalDraft", movement, cart: "cart" });
  const compiled: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({ roots: [scope.define(tow)] });
  if (!compiled.success) assert.fail(compiled.errors[0]!.reason);
  const plan: IAutoMovieMotionPlan = compiled.value;
  const first: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([clock, rig, trailer(73)]);
  if (!first.success) assert.fail(first.errors[0]!.reason);
  const one: IAutoMovieMotionOutput | undefined = first.value[0];
  assert.ok(one?.type === "animalDraft" && one.value.success);
  const next: IAutoMovieMotionDraftCartBinding = trailer(95);
  const second: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([clock, rig, next]);
  if (!second.success) assert.fail(second.errors[0]!.reason);
  const two: IAutoMovieMotionOutput | undefined = second.value[0];
  assert.ok(two?.type === "animalDraft" && two.value.success);
  assert.equal(schedules, 1);
  assert.equal(two.value.value.animal.plan, one.value.value.animal.plan);
  assert.equal(two.value.value.cart.entity, next.value.entity);

  const flat: IAutoMovieMotionDefinition = scope.define(tow);
  const coupled: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({ roots: [{
    ...flat, commands: [
      ...flat.commands.slice(0, 2),
      {
        type: "call", source: "draw",
        bindings: [
          { type: "slot", slot: 1, target: "lead" },
          { type: "input", source: "cart", target: "cart" },
        ],
        definition: {
          name: "follow", parameters: [{ type: "leggedMove", name: "lead" }, { type: "draftCart", name: "cart" }],
          commands: [
            { type: "receive", kind: "leggedMove", source: "lead", input: "lead" },
            { type: "solve", source: "draw", law: { type: "animalDraft", movement: 0, cart: "cart" } },
          ],
          outputs: [1],
        },
      },
    ],
  }] });
  if (!coupled.success) assert.fail(coupled.errors[0]!.reason);
  const rejected: [IAutoMovieMotionLeggedTimingBinding, IAutoMovieMotionLeggedSupportBinding, IAutoMovieMotionDraftCartBinding] = [
    { ...clock, generation: 2, value: { ...timing, body: { ...timing.body, hip: 0 } } },
    rig,
    { ...next, generation: 96, value: { ...next.value, site: "absent" } },
  ];
  const invalid: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind(rejected);
  if (!invalid.success) assert.fail(invalid.errors[0]!.reason);
  const result: IAutoMovieMotionOutput | undefined = invalid.value[0];
  assert.ok(result?.type === "animalDraft" && !result.value.success);
  assert.equal(result.value.value, null);
  assert.equal(result.value.errors.length, 2);
  assert.equal(result.value.errors[0]!.path.endsWith("body.hip"), true);
  assert.equal(result.value.errors[1]!.path, "$input.cart.site");
  const nested: ReturnType<IAutoMovieMotionPlan["bind"]> = coupled.value.bind(rejected);
  if (!nested.success) assert.fail(nested.errors[0]!.reason);
  const child: IAutoMovieMotionOutput | undefined = nested.value[0];
  assert.ok(child?.type === "animalDraft" && !child.value.success);
  assert.deepEqual(child.occurrence.path, [2, 1]);
  assert.deepEqual(child.value, result.value);
});

test("a mounted hand edit, a raised support and a moving court invalidate independent branches", (): void => {
  const { entity, ...timing }: ReturnType<typeof horseWalk> = horseWalk();
  const root: IAutoMovieMotionDefinition = {
    name: "ride beside a turning car and a bouncing ball",
    parameters: [
      { type: "leggedTiming", name: "walk" }, { type: "leggedSupport", name: "horse" },
      { type: "seconds", name: "opening" }, { type: "seconds", name: "closing" },
      { type: "seconds", name: "release" }, { type: "ackermannVehicle", name: "car" },
      { type: "vehicleCourse", name: "course" }, { type: "flightLaunch", name: "ball" },
      { type: "flightPlane", name: "court" }, { type: "flightBounce", name: "material" },
      { type: "opaque", name: "synthesize" }, { type: "opaque", name: "flexion" },
    ],
    commands: [
      { type: "solve", source: "walk", law: { type: "leggedTiming", timing: "walk" } },
      { type: "solve", source: "fit", law: { type: "leggedMove", timing: 0, support: "horse" } },
      { type: "capture", source: "hold the mount at the cut", movement: 1, instant: "opening",
        start: "opening", end: "closing",
        channel: { type: "transform", name: "pose", entity: "horse", fromFrame: "mount", toFrame: "world" } },
      { type: "curve", source: "reach", start: "opening", end: "release", shape: "linear",
        keys: {
          type: "transform",
          channel: { type: "transform", name: "pose", entity: "rider", fromFrame: "hand", toFrame: "mount" },
          from: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieCoreQuaternion.identity() },
          to: { position: { x: 0, y: 0, z: 0.5 }, rotation: AutoMovieCoreQuaternion.identity() },
        } },
      { type: "composeFrame", source: "carried", parent: 2, local: 3 },
      { type: "solve", source: "drive", law: { type: "ackermannDrive", vehicle: "car", course: "course" } },
      { type: "solve", source: "drop", law: { type: "flightLaunch", launch: "ball" } },
      { type: "solve", source: "impact", law: { type: "flightImpact", flight: 6, plane: "court" } },
      { type: "solve", source: "bounce", law: { type: "flightContinuation", impact: 7, bounce: "material" } },
      { type: "opaque", source: "resume rider", input: "synthesize" },
      { type: "check", source: "supported rider action", input: { type: "slot", slot: 9 }, minimum: 1, maximum: 1 },
      { type: "opaque", source: "carried wrist", input: "flexion" },
    ],
    outputs: [1, 2, 4, 5, 7, 8, 11],
  };
  const program: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({ roots: [root] });
  if (!program.success) assert.fail(program.errors[0]!.reason);
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let schedules: number = 0;
  let impacts: number = 0;
  let syntheses: number = 0;
  let wrists: number = 0;
  function pose(flexion: number): IAutoMoviePose {
    return {
      skeleton: "rider", root: null,
      joints: [{ bone: "leftHand", flexion, abduction: null, twist: null }],
    };
  }
  const context: IAutoMovieActorContext = {
    skeleton: "rider", position: zero, facingDeg: 0, speed: 0, eyeHeight: 1.6,
    gaits: [], restPose: pose(0),
  };
  const synthesize: IAutoMovieActionSynthesizer = AutoMovieCorePerformance.makeActorSynthesizer(
    new Map([["rider", context]]), new Map(),
  );
  // Keep synthesis live. Only a successful callback supplies an angle to
  // the graph. No sentinel angle stands for a missing clip.
  function resume(angle: number | null, supported: boolean): IAutoMovieMotionBinding[] {
    const previous: IAutoMovieBeatEndState | null = angle === null ? null : {
      beat: "arrive", shot: "ride",
      actors: [{
        node: "rider", pose: pose(angle), motion: null, time: 1,
        facing: { x: 0, y: 0, z: 1 }, gaitPhase: null, rootVelocity: null, footPlants: null, mount: null,
        transform: { translation: zero, rotation: AutoMovieCoreQuaternion.identity(), scale: { x: 1, y: 1, z: 1 } },
      }],
    };
    const action: IAutoMovieActionCall = supported
      ? { actor: "rider", verb: "hold", start: 0, duration: 1 }
      : { actor: "rider", verb: "enact", clip: "unavailable", start: 0, duration: 1 };
    let clip: IAutoMovieMotion | null = null;
    return [
      { type: "opaque", name: "synthesize", read(): number {
        ++syntheses;
        clip = synthesize(action, "rider", previous);
        return clip === null ? 0 : 1;
      } },
      { type: "opaque", name: "flexion", read(): number {
        ++wrists;
        const value: number | null | undefined = clip?.keyframes[0]?.pose.joints[0]?.flexion;
        assert.ok(typeof value === "number");
        return value;
      } },
    ];
  }
  const road: IAutoMovieMotionTrajectory.IPlan = vehicleEntities.plan({
    start: { x: 1, z: 0, heading: 0 }, legs: [{ kind: "turn", radius: 12, angle: 90 }],
    cruise: 2, acceleration: 1, deceleration: 1,
  });
  const stable: IAutoMovieMotionBinding[] = [
    { type: "leggedTiming", name: "walk", generation: 1, value: {
      ...timing, get trajectory(): IAutoMovieMotionTrajectory.IPlan {
        ++schedules;
        return timing.trajectory;
      },
    } },
    { type: "seconds", name: "opening", value: 1 },
    { type: "seconds", name: "closing", value: 3 },
    { type: "ackermannVehicle", name: "car", generation: 1, value: vehicleEntities.car() },
    { type: "vehicleCourse", name: "course", generation: 1, value: { trajectory: road } },
    { type: "flightLaunch", name: "ball", generation: 1, value: {
      origin: { ...zero, y: 17 / 8 }, radius: 1 / 8, velocity: { ...zero, y: -1 },
      gravity: zero, scope: { start: 0, end: 3 },
    } },
    { type: "flightBounce", name: "material", generation: 1,
      value: { restitution: 0.5, friction: 0, gyration: 0.4 } },
  ];
  const level: IAutoMovieMotionLeggedSupportBinding = {
    type: "leggedSupport", name: "horse", generation: 1, value: { entity },
  };
  const floor: IAutoMovieMotionFlightPlaneBinding = {
    type: "flightPlane", name: "court", generation: 1, value: {
      id: "floor", point: zero, normal: { ...zero, y: 1 },
      get velocity(): IAutoMovieVector3 { ++impacts; return zero; },
    },
  };
  interface IReading {
    horse: IAutoMovieMotionEntityPlan;
    car: IAutoMovieMotionEntityPlan;
    hand: IAutoMovieMotionTransformTrack;
    mount: IAutoMovieMotionTransformTrack;
  }
  const plan: IAutoMovieMotionPlan = program.value;
  function bind(
    support: IAutoMovieMotionLeggedSupportBinding,
    release: number,
    surface: IAutoMovieMotionFlightPlaneBinding,
    previous: number | null = null,
  ): IReading {
    const result: ReturnType<typeof plan.bind> = plan.bind([
      ...stable, support, surface, { type: "seconds", name: "release", value: release },
      ...resume(previous, true),
    ]);
    if (!result.success) assert.fail(result.errors[0]!.reason);
    const [walk, anchor, reach, drive, impact, bounce, wrist]: readonly IAutoMovieMotionOutput[] = result.value;
    assert.ok(wrist?.type === "scalar" && Object.is(wrist.value, previous ?? 0));
    assert.ok(walk?.type === "leggedMove" && walk.value.success);
    assert.ok(anchor?.type === "frame" && anchor.value.success);
    assert.ok(reach?.type === "frame" && reach.value.success);
    assert.ok(drive?.type === "ackermannDrive" && drive.value.success);
    assert.ok(impact?.type === "flightImpact" && impact.value.success && impact.value.value);
    assert.ok(bounce?.type === "flightContinuation" && bounce.value.success && bounce.value.value);
    // A two-metre gap closes at 1 or 2 m/s. Half restitution reverses
    // approach speed in the surface frame. Both instants are exact.
    assert.equal(impact.value.value.time, surface === floor ? 2 : 1);
    assert.equal(impact.value.value.before.velocity.y, -1);
    assert.equal(bounce.value.value.after.velocity.y, surface === floor ? 0.5 : 2);
    assertReplay(bounce.value.value.after.position, impact.value.value.before.position);
    return {
      horse: walk.value.value.plan, car: drive.value.value,
      hand: reach.value.value, mount: anchor.value.value,
    };
  }
  const first: IReading = bind(level, 3, floor);
  const unsupported: ReturnType<typeof plan.bind> = plan.bind([
    ...stable, level, floor, { type: "seconds", name: "release", value: 3 },
    ...resume(25, false),
  ]);
  assert.ok(!unsupported.success);
  assert.equal(unsupported.errors[0]!.origin, "supported rider action");
  assert.equal(wrists, 1);
  const resumed: IReading = bind(level, 3, floor, 25);
  assert.equal(resumed.horse, first.horse);
  assert.equal(resumed.hand.at, first.hand.at);
  const faster: IReading = bind(level, 2, floor, -10);
  assert.equal(first.mount.channel.entity, "horse");
  assert.equal(first.hand.channel.entity, "rider");
  assert.equal(first.horse, faster.horse);
  assert.equal(first.mount.at, faster.mount.at);
  assert.notEqual(first.hand.at, faster.hand.at);
  const held: IAutoMovieRigidTransform = first.horse.pose(1).root;
  function distance(track: IAutoMovieMotionTransformTrack, time: number): number {
    const point: IAutoMovieVector3 = track.at(time).position;
    return Math.hypot(point.x - held.position.x, point.y - held.position.y, point.z - held.position.z);
  }
  for (const time of [3, 1, 2, 0, 2, 4, 1]) {
    assertReplay(first.mount.at(time), held);
    assert.ok(nclose(distance(first.hand, time), time <= 1 ? 0 : time === 2 ? 0.25 : 0.5));
    assert.ok(nclose(distance(faster.hand, time), time <= 1 ? 0 : 0.5));
  }
  const rising: IReading = bind(level, 2, {
    ...floor, generation: 2, value: {
      id: "floor", point: zero, normal: { ...zero, y: 1 },
      get velocity(): IAutoMovieVector3 { ++impacts; return { ...zero, y: 1 }; },
    },
  });
  assert.equal(rising.horse, first.horse);
  assert.equal(rising.hand.at, faster.hand.at);
  assert.equal(impacts, 2);
  const lifted: IReading = bind({
    ...level, generation: 2, value: { entity, ground: { height: (): number => 0.1 } },
  }, 2, floor);
  assert.notEqual(lifted.horse, first.horse);
  assert.notEqual(lifted.hand.at, faster.hand.at);
  assert.ok(nclose(lifted.hand.at(2).position.y - faster.hand.at(2).position.y, 0.1));
  assert.equal(schedules, 1);
  assert.equal(impacts, 3);
  assert.equal(syntheses, 6);
  assert.equal(wrists, 5);
  for (const other of [faster, rising, lifted]) assert.equal(other.car, first.car);
  assertReplay(first.mount.at(1), held);
});
