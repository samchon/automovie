import assert from "node:assert/strict";
import { test } from "vitest";

import type { IArchetypeBinding } from "./IArchetypeBinding";
import type { IArchetypeOperation } from "./IArchetypeOperation";
import type { IArchetypePlan } from "./IArchetypePlan";
import { compileArchetypePlan } from "./compileArchetypePlan";

interface IInputs {
  length: number;
  density: number;
  color?: string | undefined;
}

interface IOutputs {
  volume: number;
  centre: number;
  mass: number;
  moment: number;
  material: string;
}

type Operation = IArchetypeOperation<IInputs, IOutputs>;
type Binding = IArchetypeBinding<IInputs, IOutputs>;

test("serialized edits reuse equal subtrees while in-place edits leave earlier bindings unchanged", (): void => {
  const source = { axis: { knots: [1, 3] }, finish: { density: 2 } };
  const calls: string[] = [];
  const plan = compileArchetypePlan<typeof source, Pick<IOutputs, "volume" | "mass">>([
    {
      id: "volume", source: "bar", inputs: ["axis"], dependencies: [],
      frame: "model", unit: "m³",
      evaluate: ({ axis }) => {
        calls.push("volume");
        return axis.knots[1]! - axis.knots[0]!;
      },
    },
    {
      id: "mass", source: "material", inputs: ["finish"], dependencies: ["volume"],
      frame: "model", unit: "kg",
      evaluate: ({ finish }, read) => {
        calls.push("mass");
        return finish.density * read("volume");
      },
    },
  ]);
  const before = plan.bind(source);
  assert.equal(before.read("mass"), 4);
  const worker = plan.bind(structuredClone(source), before);
  const restored = plan.bind(JSON.parse(JSON.stringify(source)), worker);
  assert.equal(restored.read("mass"), 4);
  assert.equal(restored.inputs.axis, before.inputs.axis);
  assert.deepEqual(calls, ["volume", "mass"]);
  source.finish.density = 3;
  const dense = plan.bind(source, restored);
  assert.equal(dense.read("mass"), 6);
  assert.deepEqual(calls, ["volume", "mass", "mass"]);
  source.axis.knots[1] = 5;
  const longer = plan.bind(source, dense);
  source.axis.knots[1] = 7;
  assert.equal(longer.read("mass"), 12);
  assert.equal(before.read("mass"), 4);
  assert.equal(before.inputs.axis.knots[1], 3);
  assert.deepEqual(calls, ["volume", "mass", "mass", "volume", "mass"]);
});

test("a diamond shares demand and invalidates unread descendants across successive edits", (): void => {
  const calls: string[] = [];
  const operations: Operation[] = [
    {
      id: "moment", source: "beam.moment", unit: "kg m", frame: "model",
      inputs: [], dependencies: ["centre", "mass"],
      evaluate: (_, read) => {
        calls.push("moment");
        return read("centre") * read("mass");
      },
    },
    {
      id: "centre", source: "beam.centre", unit: "m", frame: "model",
      inputs: [], dependencies: ["volume"],
      evaluate: (_, read) => {
        calls.push("centre");
        return read("volume") / 2;
      },
    },
    {
      id: "mass", source: "beam.mass", unit: "kg", frame: "scalar",
      inputs: ["density"], dependencies: ["volume"],
      evaluate: ({ density }, read) => {
        calls.push("mass");
        return density * read("volume");
      },
    },
    {
      id: "volume", source: "beam.unitSection", unit: "m³", frame: "local",
      inputs: ["length"], dependencies: [],
      evaluate: ({ length }) => {
        calls.push("volume");
        return length;
      },
    },
    {
      id: "material", source: "beam.color", unit: "sRGB", frame: "local",
      inputs: ["color"], dependencies: [],
      evaluate: (input) => {
        calls.push("material");
        return Object.hasOwn(input, "color") ? input.color ?? "clear" : "stock";
      },
    },
  ];
  const plan: IArchetypePlan<IInputs, IOutputs> = compileArchetypePlan<IInputs, IOutputs>(operations);
  const input: IInputs = { length: 4, density: 2 };
  const first: Binding = plan.bind(input);
  assert.equal(first.read("moment"), 16);
  assert.equal(first.read("mass"), 8);
  assert.deepEqual(calls, ["volume", "centre", "mass", "moment"]);
  calls.length = 0;
  const second: Binding = plan.bind({ ...input, density: 3 }, first);
  assert.equal(second.read("centre"), 2);
  assert.equal(second.read("material"), "stock");
  const third: Binding = plan.bind({ ...input, density: 3, color: undefined }, second);
  assert.equal(third.read("material"), "clear");
  assert.equal(third.read("moment"), 24);
  assert.deepEqual(calls, ["material", "material", "mass", "moment"]);
  calls.length = 0;
  const replacement: Binding = plan.bind({ ...input, length: 8 }, third);
  assert.equal(replacement.read("moment"), 64);
  assert.deepEqual(calls, ["volume", "centre", "mass", "moment"]);
  assert.equal(first.read("moment"), 16);
  const other: Binding = compileArchetypePlan<IInputs, IOutputs>(operations).bind(input, first);
  assert.equal(other.slots.size, 0);
});

test("an unchanged section cuts off mass work only after the new section is demanded", (): void => {
  const calls: string[] = [];
  const plan: IArchetypePlan<IInputs, IOutputs> = compileArchetypePlan<IInputs, IOutputs>([
    {
      id: "volume", source: "beam.orientedLength", inputs: ["length"], dependencies: [],
      frame: "local", unit: "m³",
      evaluate: ({ length }) => {
        calls.push("volume");
        return Math.abs(length);
      },
    },
    {
      id: "mass", source: "beam.mass", inputs: ["density"], dependencies: ["volume"],
      frame: "local", unit: "kg",
      unchanged: (before, after) => Object.is(before("volume"), after("volume")),
      evaluate: ({ density }, read) => {
        calls.push("mass");
        return density * read("volume");
      },
    },
    {
      id: "moment", source: "beam.firstMoment", inputs: [], dependencies: ["mass"],
      frame: "model", unit: "kg m",
      evaluate: (_, read) => {
        calls.push("moment");
        return 2 * read("mass");
      },
    },
  ]);
  const first: Binding = plan.bind({ length: 3, density: 4 });
  assert.equal(first.read("moment"), 24);
  calls.length = 0;
  const flipped: Binding = plan.bind({ length: -3, density: 4 }, first);
  const fork: Binding = flipped.fork();
  assert.deepEqual(calls, []);
  assert.equal(fork.read("moment"), 24);
  assert.equal(flipped.slots.size, 0);
  assert.equal(flipped.read("moment"), 24);
  assert.deepEqual(calls, ["volume", "volume"]);
  const denser: Binding = plan.bind({ length: 3, density: 5 }, flipped);
  assert.equal(denser.read("moment"), 30);
  assert.equal(plan.bind({ length: 4, density: 5 }, denser).read("moment"), 40);
  assert.deepEqual(calls, ["volume", "volume", "volume", "mass", "moment", "volume", "mass", "moment"]);
});

test("read-only requests share prepared slots until either side extends its own results", (): void => {
  const original: Binding = compileArchetypePlan<IInputs, IOutputs>([
    {
      id: "volume", source: "beam.volume", inputs: ["length"], dependencies: [],
      frame: "local", unit: "m³", evaluate: ({ length }) => length,
    },
    {
      id: "mass", source: "beam.mass", inputs: ["density"], dependencies: ["volume"],
      frame: "local", unit: "kg", evaluate: ({ density }, read) => density * read("volume"),
    },
    {
      id: "centre", source: "beam.centre", inputs: ["length"], dependencies: [],
      frame: "local", unit: "m", evaluate: ({ length }) => length / 2,
    },
  ]).bind({ length: 3, density: 4 });
  assert.equal(original.read("volume"), 3);
  const left: Binding = original.fork();
  const right: Binding = left.fork();
  assert.equal(right.read("volume"), 3);
  assert.equal(right.slots, original.slots);
  assert.equal(original.read("mass"), 12);
  assert.equal(left.slots.has("mass"), false);
  assert.equal(right.slots, left.slots);
  assert.equal(left.read("centre"), 1.5);
  assert.equal(right.slots.has("centre"), false);
  assert.equal(original.slots.has("centre"), false);
  assert.equal(right.read("mass"), 12);
  assert.equal(left.slots.has("mass"), false);
});

test("disconnected structural defects report source paths without running any kernel", (): void => {
  let calls: number = 0;
  const common = {
    frame: "model", unit: "m", inputs: [],
    evaluate: (): number => ++calls,
  };
  assert.throws(() => compileArchetypePlan<IInputs, IOutputs>([
    { ...common, id: "volume", source: "parts.top", dependencies: [] },
    { ...common, id: "volume", source: "parts.other", dependencies: ["moment"] },
    { ...common, id: "mass", source: "parts.left", dependencies: ["centre"] },
    { ...common, id: "centre", source: "parts.right", dependencies: ["mass"] },
  ]), /parts.other: duplicate volume at parts.top\nparts.other: missing moment\ncycle: parts.left -> parts.right -> parts.left/);
  assert.equal(calls, 0);
});

test("a discarded fork cannot publish an intermediate fact or inherit an undeclared operand", (): void => {
  const original: Binding = compileArchetypePlan<IInputs, IOutputs>([
    {
      id: "volume", source: "beam.volume", inputs: ["length"], dependencies: [],
      frame: "local", unit: "m³", evaluate: ({ length }) => length,
    },
    {
      id: "mass", source: "beam.mass", inputs: ["density"], dependencies: [],
      frame: "local", unit: "kg", evaluate: ({ density }, read) => density * read("volume"),
    },
  ]).bind({ length: 3, density: 4 });
  const staged: Binding = original.fork();
  assert.equal(staged.read("volume"), 3);
  assert.throws(() => staged.read("mass"), /beam.mass: undeclared dependency volume/);
  assert.equal(original.slots.size, 0);
  assert.equal(original.read("volume"), 3);
});
