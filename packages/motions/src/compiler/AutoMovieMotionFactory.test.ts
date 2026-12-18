import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionBinding,
  IAutoMovieMotionCall,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionFlightLaunchLaw,
  IAutoMovieMotionOutput,
  IAutoMovieMotionParameter,
  IAutoMovieMotionPlan,
  IAutoMovieMotionProgramError,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCompiler } from "./AutoMovieMotionCompiler";
import { AutoMovieMotionFactory as Factory } from "./AutoMovieMotionFactory";

type ICompilation = ReturnType<typeof AutoMovieMotionCompiler.compile>;
type IBinding = ReturnType<IAutoMovieMotionPlan["bind"]>;
type IPracticeInputs = Record<"first" | "second", "flightLaunch">
  & Record<"platform", "flightPlane">
  & Record<"material", "flightBounce">;
type IAnnotatedLaunch = Factory.ILaw<IPracticeInputs, "practice", IAutoMovieMotionFlightLaunchLaw>
  & Record<"metadata", never>;
type IRideInputs = Record<"walk", "leggedTiming"> & Record<"horse", "leggedSupport">;
type IDraftInputs = IRideInputs & Record<"cart", "draftCart">;
type IDriveInputs = Record<"rig", "ackermannVehicle"> & Record<"road", "vehicleCourse">;

test("a second ball can be inserted without redirecting the first contact", (): void => {
  let reads: number = 0;
  const parameters: IPracticeInputs = {
    get first(): "flightLaunch" {
      ++reads;
      Object.defineProperty(parameters, "platform", { enumerable: true });
      return "flightLaunch";
    },
    second: "flightLaunch",
    platform: "flightPlane", material: "flightBounce",
  };
  // Object.entries checks visibility when it reaches each original key.
  Object.defineProperty(parameters, "platform", { enumerable: false });
  const drill: Factory.IScope<typeof parameters, "practice"> = Factory.scope("practice", parameters);
  assert.equal(reads, 1);
  drill.solve("serve", { type: "flightLaunch", launch: "second" });
  let tagReads: number = 0;
  const declaration: IAnnotatedLaunch = {
    get type(): "flightLaunch" {
      ++tagReads;
      return "flightLaunch";
    },
    get launch(): "first" | "second" {
      return ++reads === 2 ? "first" : "second";
    },
    get metadata(): never {
      throw new Error("Only declared law fields should be read.");
    },
  };
  const drop: Factory.ISlot<"flightLaunch", "practice"> =
    drill.solve("drop", declaration);
  assert.equal(reads, 2);
  const hit: Factory.ISlot<"flightImpact", "practice"> =
    drill.solve("meet", { type: "flightImpact", flight: drop, plane: "platform" });
  const contact: IAutoMovieMotionDefinition = drill.define(hit);
  const rebound: Factory.ISlot<"flightContinuation", "practice"> =
    drill.solve("rebound", { type: "flightContinuation", impact: hit, bounce: "material" });
  const compiled: ICompilation = AutoMovieMotionCompiler.compile({
    roots: [structuredClone(drill.define(rebound, hit))],
  });
  if (!compiled.success) assert.fail(compiled.errors[0]!.reason);
  assert.equal(contact.commands.length, 3);
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const result: IBinding = compiled.value.bind([
    {
      name: "first", type: "flightLaunch", generation: 0,
      value: {
        origin: { ...zero, y: 17 / 8 }, velocity: { ...zero, y: -1 },
        gravity: zero, radius: 1 / 8, scope: { start: 4, end: 7 },
      },
    },
    {
      name: "platform", type: "flightPlane", generation: 0,
      value: {
        id: "floor", point: zero, normal: { ...zero, y: 1 }, velocity: { ...zero, y: 1 },
      },
    },
    {
      name: "material", type: "flightBounce", generation: 0,
      value: { restitution: 0.5, friction: 0, gyration: 2 / 3 },
    },
  ]);
  if (!result.success) assert.fail(result.errors[0]!.reason);
  const [arc, impact]: readonly IAutoMovieMotionOutput[] = result.value;
  assert.ok(arc?.type === "flightContinuation" && arc.value.success && arc.value.value !== null);
  assert.ok(impact?.type === "flightImpact" && impact.value.success && impact.value.value !== null);
  // The initial 2 m gap closes at 2 m/s. Restitution halves relative speed.
  assert.ok(nclose(impact.value.value.time, 5));
  assert.ok(nclose(arc.value.value.after.velocity.y, 2));
  assert.equal(reads, 2);
  assert.equal(tagReads, 1);
});

test("gait projections retain separate demands and reject copied and foreign slots", (): void => {
  const inputs: IDraftInputs = { walk: "leggedTiming", horse: "leggedSupport", cart: "draftCart" };
  const ride: Factory.IScope<typeof inputs, "ride"> = Factory.scope("ride", inputs);
  const other: typeof ride = Factory.scope("ride", inputs);
  const gait: Factory.ISlot<"leggedTiming", "ride"> =
    ride.solve("walk", { type: "leggedTiming", timing: "walk" });
  const foreign: Factory.ISlot<"leggedTiming", "ride"> =
    other.solve("walk", { type: "leggedTiming", timing: "walk" });
  for (const timing of [foreign, { ...gait }, structuredClone(gait)])
    assert.throws(
      (): unknown => Reflect.apply(ride.solve, ride, ["plant", { type: "leggedFootfalls", timing }]),
      { name: "TypeError", message: /ride.*plant.*law\.timing/ },
    );
  const contacts: Factory.ISlot<"leggedFootfalls", "ride"> =
    ride.solve("plant", { type: "leggedFootfalls", timing: gait });
  assert.throws(
    (): IAutoMovieMotionDefinition => other.define(contacts),
    { name: "TypeError", message: /ride.*outputs\[0\]/ },
  );
  const move: Factory.ISlot<"leggedMove", "ride"> =
    ride.solve("ride", { type: "leggedMove", timing: gait, support: "horse" });
  const tow: Factory.ISlot<"animalDraft", "ride"> =
    ride.solve("tow", { type: "animalDraft", movement: move, cart: "cart" });
  for (const [selection, expected] of [
    [contacts, ["walk"]],
    [tow, ["walk", "horse", "cart"]],
  ] as const) {
    const program: ICompilation = AutoMovieMotionCompiler.compile({ roots: [ride.define(selection)] });
    if (!program.success) assert.fail(program.errors[0]!.reason);
    const bound: IBinding = program.value.bind([]);
    assert.ok(!bound.success);
    assert.deepEqual(bound.errors.map((error: IAutoMovieMotionProgramError): unknown => error.value), expected);
  }
});

test("untyped local mistakes reach the compiler together in source order", (): void => {
  const inputs: IRideInputs = { walk: "leggedTiming", horse: "leggedSupport" };
  const d: Factory.IScope<typeof inputs, "ride"> = Factory.scope("ride", inputs);
  const gait: Factory.ISlot<"leggedTiming", "ride"> =
    d.solve("walk", { type: "leggedTiming", timing: "walk" });
  const move: Factory.ISlot<"leggedMove", "ride"> =
    d.solve("ride", { type: "leggedMove", timing: gait, support: "horse" });
  // Model an untyped caller passing a move as timing and publishing private timing.
  Reflect.apply(d.solve, d, ["plant", { type: "leggedFootfalls", timing: move }]);
  const result: ICompilation = AutoMovieMotionCompiler.compile({ roots: [Reflect.apply(d.define, d, [gait])] });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error: IAutoMovieMotionProgramError): string => error.path), [
    "roots[0].commands[2].law.timing",
    "roots[0].outputs[0]",
  ]);
});

test("an unknown operation cannot append a malformed solve", (): void => {
  const d: Factory.IScope<Record<"ball", "flightLaunch">, "match"> = Factory.scope("match", { ball: "flightLaunch" });
  for (const type of ["toString", "unknown"])
    assert.throws(
      (): unknown => Reflect.apply(d.solve, d, ["serve", { type }]),
      { name: "TypeError", message: /match.*serve.*law\.type/ },
    );
  const ball: Factory.ISlot<"flightLaunch", "match"> =
    d.solve("drop", { type: "flightLaunch", launch: "ball" });
  assert.deepEqual(d.define(ball).outputs, [0]);
});

test("each selection owns a frozen definition with shared immutable commands", (): void => {
  const d: Factory.IScope<Record<"ball", "flightLaunch">, "match"> = Factory.scope("match", { ball: "flightLaunch" });
  const ball: Factory.ISlot<"flightLaunch", "match"> =
    d.solve("serve", { type: "flightLaunch", launch: "ball" });
  const a: IAutoMovieMotionDefinition = d.define(ball);
  const b: IAutoMovieMotionDefinition = d.define(ball);
  assert.notEqual(a, b);
  assert.equal(a.commands[0], b.commands[0]);
  for (const record of [a, a.parameters, a.commands, a.outputs, a.commands[0]])
    assert.ok(Object.isFrozen(record));
});

test("the compiler reports a missing course once per definition at its first use", (): void => {
  const inputs: IDriveInputs = {
    get rig(): "ackermannVehicle" {
      Object.defineProperty(inputs, "road", { enumerable: false });
      return "ackermannVehicle";
    },
    get road(): "vehicleCourse" {
      throw new Error("A hidden declaration must not be read.");
    },
  };
  const d: Factory.IScope<typeof inputs, "drive"> =
    Factory.scope("drive", inputs);
  const ride: Factory.ISlot<"ackermannDrive", "drive"> =
    d.solve("turn", { type: "ackermannDrive", vehicle: "rig", course: "road" });
  const shared: IAutoMovieMotionDefinition = d.define(ride);
  // The final call has identical commands and a distinct definition.
  const calls: IAutoMovieMotionCall[] = [shared, shared, d.define(ride)].map(
    (definition: IAutoMovieMotionDefinition, index: number): IAutoMovieMotionCall => ({
      type: "call", source: `lap${index}`, definition,
      bindings: [{ type: "input", source: "car", target: "rig" }],
    }),
  );
  const result: ICompilation = AutoMovieMotionCompiler.compile({
    roots: [{
      name: "race",
      parameters: [{ type: "ackermannVehicle", name: "car" }],
      commands: calls,
      outputs: [0, 1, 2],
    }],
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error: IAutoMovieMotionProgramError): string => error.path), [
    "roots[0].commands[0].definition.commands[0].law.course",
    "roots[0].commands[2].definition.commands[0].law.course",
  ]);
});

test("two literal calls can share a factory definition with separate launch inputs", (): void => {
  const d: Factory.IScope<Record<"ball", "flightLaunch">, "serve"> = Factory.scope("serve", { ball: "flightLaunch" });
  const definition: IAutoMovieMotionDefinition = d.define(d.solve("drop", { type: "flightLaunch", launch: "ball" }));
  const names: string[] = ["left", "right"];
  const plan: ICompilation = AutoMovieMotionCompiler.compile({
    roots: [{
      name: "pair",
      parameters: names.map((name: string): IAutoMovieMotionParameter => ({ name, type: "flightLaunch" })),
      commands: names.map((source: string): IAutoMovieMotionCall => ({
        type: "call", source, definition,
        bindings: [{ type: "input", source, target: "ball" }],
      })),
      outputs: [1, 0],
    }],
  });
  if (!plan.success) assert.fail(plan.errors[0]!.reason);
  const result: IBinding = plan.value.bind(names.map((name: string, i: number): IAutoMovieMotionBinding => ({
    type: "flightLaunch", name, generation: 0,
    value: {
      origin: { x: i, y: 1, z: 0 }, velocity: { x: 0, y: -1, z: 0 },
      gravity: { x: 0, y: 0, z: 0 }, radius: 1 / 8, scope: { start: 0, end: 1 },
    },
  })));
  if (!result.success) assert.fail(result.errors[0]!.reason);
  assert.deepEqual(
    result.value.map((item: IAutoMovieMotionOutput): readonly number[] => item.occurrence.path),
    [[1, 0], [0, 0]],
  );
  for (const [i, item] of result.value.entries()) {
    assert.ok(item.type === "flightLaunch" && item.value.success);
    assert.ok(nclose(item.value.value.at(0).position.x, 1 - i));
  }
});
