import type { IAutoMoviePartLeaf, IAutoMoviePartPort, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";

type Height = IAutoMoviePartLeaf.IRisingPlace["value"];
type Shape = IAutoMoviePartLeaf["element"]["shape"];

const seat: IAutoMoviePartPort = { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" };

/** A leaf of 1 kg. A list of places is stated only where one is given. */
const leaf = (
  shape: Shape,
  rising?: readonly IAutoMoviePartLeaf.IRisingPlace[],
): IAutoMoviePartLeaf => ({
  type: "leaf",
  element: { shape, weight: { type: "measured", kg: 1 }, color: "#808080", roughness: 0.5 },
  ports: { seat },
  ...(rising && { rising }),
});

const box = { type: "box", width: 0.2, height: 0.2, depth: 0.2 } as const;

/** A square column of side 0.1 with a level section at each height. */
const column = (heights: readonly number[]): Shape => ({
  type: "loft",
  outer: heights.map((y): IAutoMovieVector3[] => [
    { x: 0, y, z: 0 }, { x: 0.1, y, z: 0 }, { x: 0.1, y, z: 0.1 }, { x: 0, y, z: 0.1 },
  ]),
});

/** Stations of the caller, each at its own index. */
const stations = (heights: readonly Height[]): readonly IAutoMoviePartLeaf.IRisingPlace[] =>
  heights.map((value, i) => ({ path: ["stations", i, "y"], value }));

const assemble = (
  part: Parameters<typeof AutoMovieGeometryModel.assemblePart>[0]["root"]["part"],
  names: { readonly bindings?: Record<string, number>; readonly units?: Record<string, string> } = {},
) => AutoMovieGeometryModel.assemblePart({ id: "vase", root: { part }, ...names });

type Result = ReturnType<typeof assemble>;

/** Every error with its whole path, that of a shape included. */
const told = (result: Result) => (result.success ? [] : result.errors)
  .map(({ producer, kind, via, segments, value }) => ({
    producer, kind, segments: [...(via ?? []).flatMap((hop) => hop.segments), ...segments], value,
  }));

/** What is told at a place that a caller stated, whatever its index. */
const orders = (result: Result) => told(result)
  .filter(({ segments }) => !segments.includes("element") &&
    (segments.includes("stations") || segments.includes("floor")));

const low = (value: number, ...segments: (string | number)[]) =>
  ({ producer: "model.form", kind: "range", segments, value });

test("a loft tells the one station that does not rise at the path of its caller, alone and as a use", (): void => {
  const heights: readonly number[] = [0, 0.1, 0.05, 0.2];
  const bad = leaf(column(heights), stations(heights));
  // 0.2 follows 0.05, so the last station is right.
  assert.deepEqual(orders(assemble(bad)), [low(0.05, "root", "stations", 2, "y")]);

  const used = assemble({
    type: "assembly", base: "good",
    uses: { good: { part: leaf(column([0, 0.1, 0.2]), stations([0, 0.1, 0.2])) }, bad: { part: bad } },
    joins: { bad: { type: "fixed", from: { use: "good", name: "seat" }, to: { use: "bad", name: "seat" } } },
  });
  assert.deepEqual(orders(used), [low(0.05, "root", "uses", "bad", "stations", 2, "y")]);
  assert.deepEqual(told(used).filter(({ segments }) => segments[2] === "good"), []);
  assert.ok(used.value);
  // The three sections enclose two equal cells. Each owns its share of the measured kilogram.
  const { features, masses } = used.value;
  const good = features.filter(({ source }) => source.path.at(-1) === "good");
  const alone = assemble(leaf(column([0, 0.1, 0.2]), stations([0, 0.1, 0.2])));
  assert.ok(alone.success);
  assert.equal(good.length, 2);
  assert.deepEqual(good.map(({ partId }) => masses[partId]), Object.values(alone.value.masses));
  assert.equal(good.reduce((kg, { partId }) => kg + masses[partId]!, 0), 1);
});

test("a measured loft keeps the whole kilogram with the thinner cell at either end", () => {
  for (const middle of [0.25, 0.5, 0.75]) {
    const heights = [0, middle, 1];
    const made = assemble(leaf({
      type: "loft",
      outer: heights.map((y) => [
        { x: 0, y, z: 0 }, { x: 1, y, z: 0 }, { x: 1, y, z: 1 }, { x: 0, y, z: 1 },
      ]),
    }, stations(heights)));
    assert.ok(made.success);
    const kg = Object.values(made.value.masses);
    assert.deepEqual(kg, [middle, 1 - middle]);
    assert.equal(kg[0]! + kg[1]!, 1);
  }
});

test("a place is named by its path and compared with the one read before it", (): void => {
  // The floor stands between the first two stations, so the third station is the fourth place.
  const vessel = (floor: number, ...[first, ...rest]: readonly number[]) => {
    const [bottom, ...others] = stations([first!, ...rest]);
    return leaf(box, [bottom!, { path: ["floor"], value: floor }, ...others]);
  };
  for (const [part, expected] of [
    [vessel(0.005, 0, 0.1, 0.2), []],
    [vessel(0.005, 0, 0.1, 0.05), [low(0.05, "root", "stations", 2, "y")]],
    [vessel(0.12, 0, 0.1), [low(0.1, "root", "stations", 1, "y")]],
    // A place level with the one below it does not rise.
    [vessel(0, 0, 0.1), [low(0, "root", "floor")]],
  ] as const)
    assert.deepEqual(told(assemble(part)), expected);

  const fault = assemble(vessel(0.12, 0, 0.1));
  assert.ok(!fault.success);
  assert.equal(fault.errors[0]!.reason,
    'The place "stations/1/y" at 0.1 m must lie above "floor" at 0.12 m.');
});

test("a named height is compared by its bound size in metres", (): void => {
  const part = leaf(box, stations([
    0, { dimension: "waist" }, { operator: "*", left: { dimension: "waist" }, right: 0.5 }, { dimension: "rim" },
  ]));
  const units = { waist: "m", rim: "m" };
  assert.deepEqual(told(assemble(part, { bindings: { waist: 0.5, rim: 0.75 }, units })),
    [low(0.25, "root", "stations", 2, "y")]);
  assert.deepEqual(told(assemble(part, { bindings: { waist: 0.5, rim: 0.25 }, units })),
    [low(0.25, "root", "stations", 2, "y"), low(0.25, "root", "stations", 3, "y")]);
});

test("a height that cannot be read is told at its place, and its neighbours are compared", (): void => {
  const unread = (index: number) =>
    ({ producer: "model.bind", kind: "range", segments: ["root", "stations", index, "y"], value: null });
  const turn = { bindings: { turn: 0.05 }, units: { turn: "deg" } };
  for (const value of [{ dimension: "missing" }, { dimension: "turn" }]) {
    assert.deepEqual(told(assemble(leaf(box, stations([0, value, 0.1])), turn)), [unread(1)]);
    assert.deepEqual(told(assemble(leaf(box, stations([0.2, value, 0.1])), turn)),
      [unread(1), low(0.1, "root", "stations", 2, "y")]);
  }
});

test("a covered leaf tells its order once, and a leaf whose element cannot be bound tells none", (): void => {
  const bad = leaf(box, stations([0.1, 0]));
  const covered = { ...bad, layers: [{ type: "cover", order: 1, thickness: 0.01, substance: "rubber" }] } as const;
  assert.deepEqual(told(assemble(covered)), [low(0, "root", "stations", 1, "y")]);

  const unbound = assemble(leaf({ ...box, width: { dimension: "missing" } }, stations([0.1, 0])));
  assert.ok(!unbound.success);
  assert.deepEqual(orders(unbound), []);
});

test("a tube tells its own station once, and a loft without a list may descend", (): void => {
  const tube = assemble(leaf({
    type: "tube", segments: 6, stations: [0, 0.2, 0.1].map((y) => ({ y, outer: 0.1 })),
  }));
  assert.deepEqual(told(tube).filter(({ segments }) => segments.includes("stations"))
    .map(({ segments, value }) => [segments, value]),
  [[["root", "element", "shape", "stations", 2, "y"], 0.1]]);
  assert.deepEqual(told(assemble(leaf(column([0.2, 0.1, 0])))), []);
});

test("a list of places changes no solid and no mass", (): void => {
  const heights: readonly number[] = [0, 0.1, 0.2];
  const plain = assemble(leaf(column(heights)));
  const listed = assemble(leaf(column(heights), stations(heights)));
  // A list out of order is told, and the shape is still built as it is stated.
  const faulty = assemble(leaf(column(heights), stations([0, 0.2, 0.1])));
  assert.ok(plain.success && listed.success && !faulty.success);
  assert.deepEqual(listed.value, plain.value);
  assert.deepEqual(faulty.value?.solids, plain.value.solids);
  assert.deepEqual(faulty.value?.masses, plain.value.masses);
});
