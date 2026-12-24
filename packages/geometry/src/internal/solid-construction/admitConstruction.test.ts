import * as AutoMovieGeometrySolidConstructionOperations from "../../operations/AutoMovieGeometrySolidConstructionOperations";
import type {
  IAutoMovieConstructionContinuation,
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionPort,
  IAutoMovieConstructionSplit,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ConstructionShapes } from "../test/engine/construction/ConstructionShapes";
import { ConstructionSplitCompose } from "../test/engine/construction/ConstructionSplitCompose";

const admitConstruction = AutoMovieGeometrySolidConstructionOperations.admitConstruction;

test("unknown runtime tags refuse the tree before a dependent face lookup", (): void => {
  const split: IAutoMovieConstructionSplit = ConstructionSplitCompose.split({ lean: 0, two: true });
  for (const tag of ["unsupported", "constructor", "__proto__"]) {
    let reads: number = 0;
    const host: IAutoMovieConstructionNode = Object.defineProperty({ ...split.host }, "type", {
      get(): string {
        ++reads;
        return tag;
      },
    });
    const root: ReturnType<typeof admitConstruction> = admitConstruction(host);
    assert.ok(!root.success);
    assert.equal(root.errors[0]!.value, tag);
    assert.equal(reads, 1);
    const nested: ReturnType<typeof admitConstruction> = admitConstruction({
      ...split, host, count: 7,
      get hostFace(): never { throw new Error("unknown host"); },
    });
    assert.ok(!nested.success);
    assert.equal(nested.errors.length, 2);
    assert.equal(nested.errors[0]!.value, tag);
    assert.match(nested.errors[1]!.reason, /count 7/);
    assert.equal(reads, 2);
  }
});

test("composed splits read their derived seams alone in both admission and realization", (): void => {
  for (const two of [true, false]) {
    const lean: number = ConstructionSplitCompose.LEAN;
    // The two-way host intersects the two inclined radius-9 cylinders
    // on their midplane. The default host fits a three-way split.
    const root: IAutoMovieConstructionSplit = ConstructionSplitCompose.split({
      lean,
      two,
      host: two
        ? ConstructionSplitCompose.trunk(17, Math.sqrt(81 - (7.5 * Math.cos(lean)) ** 2))
        : ConstructionSplitCompose.through(lean),
    });
    for (const holder of [root, ...(root.outer ?? [])])
      Object.defineProperty(holder, "seam", {
        enumerable: true,
        get(): never { throw new Error("unexpected authored seam read"); },
      });
    assert.ok(admitConstruction(root).success);
    const realized: ReturnType<typeof ConstructionSplitCompose.realize> = ConstructionSplitCompose.realize(root);
    assert.deepEqual(realized.diagnostics, []);
    for (const child of root.children)
      assert.ok(realized.body.faces.some((face) => face.chain === child.band));
  }
});

test("authored splits require ordered phases, nonzero normals, positive rails and integer rows", (): void => {
  const root: IAutoMovieConstructionSplit = ConstructionSplitCompose.split({ lean: 0, compose: null });
  assert.ok(admitConstruction(root).success);
  const cases: IAutoMovieConstructionSplit[] = [
    { ...root, seam: { ...root.seam, startPhaseRad: root.seam.endPhaseRad } },
    { ...root, outer: [{ seam: { startPhaseRad: 0, endPhaseRad: 0 } }] },
    { ...root, rows: 1.5 },
    { ...root, rows: 0 },
    {
      ...root,
      children: [
        { ...root.children[0], rail: 0 },
        root.children[1],
        ...root.children.slice(2),
      ],
    },
    { ...root, compose: { frame: "host", plane: { point: [0, 0, 0], normal: [0, 0, 0] } } },
  ];
  for (const candidate of cases) assert.equal(admitConstruction(candidate).success, false);
});

test("continuation, port and join reject non-positive distances and fractional rows", (): void => {
  const split: IAutoMovieConstructionSplit = ConstructionSplitCompose.split({ lean: 0, two: true });
  const child: IAutoMovieConstructionSplit["children"][number] = split.children[0]!;
  const input: Pick<IAutoMovieConstructionContinuation, "name" | "host" | "hostFace" | "part" | "partFace" | "partEnd"> = {
    name: "connect",
    host: split.host, hostFace: split.hostFace,
    part: child.part, partFace: child.partFace, partEnd: child.partEnd,
  };
  const band: Pick<IAutoMovieConstructionPort, "rail" | "rows" | "count"> = { rail: child.rail, rows: 2, count: 8 };
  const continuation: IAutoMovieConstructionContinuation = {
    ...input, type: "continue", hostEnd: split.hostEnd, band,
  };
  const port: IAutoMovieConstructionPort = {
    ...input, ...band, type: "port", band: child.band,
    loop: {
      centre: { station: 0, phase: 0 },
      semi: { stationMetres: 0.01, phaseRadians: 0.1 },
      sense: 1,
    },
  };
  assert.ok(admitConstruction(continuation).success);
  assert.ok(admitConstruction(port).success);
  for (const changes of [{ rail: 0 }, { rail: -1 }, { rows: 0 }, { rows: 1.5 }]) {
    assert.ok(!admitConstruction({ ...continuation, band: { ...band, ...changes } }).success);
    assert.ok(!admitConstruction({ ...port, ...changes }).success);
  }
  const join: IAutoMovieConstructionNode = ConstructionShapes.assembly(1, "left");
  assert.ok(join.type === "join" && admitConstruction(join).success);
  assert.ok(!admitConstruction({ ...join, fair: 0 }).success);
});

test("admission reports all malformed children in order before reading any dependent inputs", (): void => {
  const split: IAutoMovieConstructionSplit = ConstructionSplitCompose.split({ lean: 0 });
  const [first, second, third] = split.children;
  assert.ok(third !== undefined);
  const malformed: IAutoMovieConstructionSplit = {
    ...split,
    children: [
      { ...first, rail: 0 },
      { ...second, partFace: "missing" },
      { ...third, rail: -1 },
    ],
  };
  const result: ReturnType<typeof admitConstruction> = admitConstruction(malformed);
  assert.ok(!result.success);
  assert.equal(result.errors.length, 3);
  assert.match(result.errors[0]!.reason, /rail 0 m of f\.0/);
  assert.match(result.errors[1]!.reason, /part face missing/);
  assert.match(result.errors[2]!.reason, /rail -1 m of f\.2/);
  assert.throws(
    () => ConstructionSplitCompose.realize(malformed),
    new Error(result.errors.map((finding) => finding.reason).join("\n")),
  );
});

test("binary subtree findings precede the parent's dependent references and preserve exceptions", (): void => {
  const split: IAutoMovieConstructionSplit = ConstructionSplitCompose.split({ lean: 0, two: true });
  const [left, right] = split.children;
  const port: IAutoMovieConstructionPort = {
    type: "port", name: "port", host: split.host, hostFace: split.hostFace,
    part: left.part, partFace: left.partFace, partEnd: left.partEnd,
    count: 8, rows: 2, rail: left.rail, band: left.band,
    loop: {
      centre: { station: 0, phase: 0 },
      semi: { stationMetres: 0.01, phaseRadians: 0.1 },
      sense: 1,
    },
  };
  const badHost: IAutoMovieConstructionPort = { ...port, collar: [] };
  const badPart: IAutoMovieConstructionPort = {
    ...port, name: "second", band: right.band,
    host: right.part, hostFace: right.partFace,
    part: { ...left.part, name: "extra" }, partFace: "extra",
    loop: { ...port.loop, bend: [0] },
  };
  const root: IAutoMovieConstructionPort = {
    ...port, name: "whole", host: badHost, part: badPart,
    get hostFace(): never { throw new Error("unresolved host"); },
  };
  const result: ReturnType<typeof admitConstruction> = admitConstruction(root);
  assert.ok(!result.success);
  // The parent also declares the host's band name. This is independent
  // of the two broken local shape definitions and their withheld faces.
  assert.equal(result.errors.length, 3);
  assert.match(result.errors[0]!.reason, /collar is not/);
  assert.match(result.errors[1]!.reason, /loop bend is not/);
  assert.match(result.errors[2]!.reason, /used twice/);
  assert.equal(result.errors[2]!.value, left.band);
  const marker: Error = new Error("authored getter");
  assert.throws(
    () => admitConstruction({
      ...port,
      get rail(): never { throw marker; },
    }),
    (error: unknown) => error === marker,
  );
});

test("invalid parent controls and child fields survive a refused host", (): void => {
  const split: IAutoMovieConstructionSplit = ConstructionSplitCompose.split({ lean: 0, two: true });
  const [a, b] = split.children;
  const mixed: IAutoMovieConstructionSplit = {
    ...split, count: 7, children: [{ ...a, rail: NaN }, b],
  };
  const result: ReturnType<typeof admitConstruction> = admitConstruction(mixed);
  assert.ok(!result.success);
  assert.equal(result.errors.length, 2);
  assert.match(result.errors[0]!.reason, /count 7/);
  assert.match(result.errors[1]!.reason, /rail NaN/);
  const failedHost: ReturnType<typeof admitConstruction> = admitConstruction({
    ...mixed,
    host: { ...split.host, name: split.name },
    get hostFace(): never { throw new Error("unpublished face"); },
  });
  assert.ok(!failedHost.success);
  assert.match(failedHost.errors[0]!.reason, /used twice/);
  assert.deepEqual(failedHost.errors.slice(1), result.errors);
  const tree: IAutoMovieConstructionNode = ConstructionShapes.assembly(1, "left");
  assert.ok(tree.type === "join" && tree.host.type === "join");
  const merges: ReturnType<typeof admitConstruction> = admitConstruction({
    ...tree, fair: -2, host: { ...tree.host, fair: -1 },
  });
  assert.ok(!merges.success);
  assert.equal(merges.errors.length, 2);
  assert.match(merges.errors[0]!.reason, /fair -1/);
  assert.match(merges.errors[1]!.reason, /fair -2/);
});

test("duplicate labels retain nested errors and repeated objects terminate the traversal", (): void => {
  const tree: ReturnType<typeof ConstructionShapes.assembly> = ConstructionShapes.assembly(1, "left");
  assert.ok(tree.type === "join" && tree.host.type === "join");
  const result: ReturnType<typeof admitConstruction> = admitConstruction({
    ...tree, host: { ...tree.host, name: tree.name, fair: NaN },
  });
  assert.ok(!result.success);
  assert.equal(result.errors.length, 2);
  assert.match(result.errors[0]!.reason, /used twice/);
  assert.match(result.errors[1]!.reason, /fair NaN/);
  const cycle: typeof tree = { ...tree };
  cycle.host = cycle;
  const refused: ReturnType<typeof admitConstruction> = admitConstruction(cycle);
  assert.ok(!refused.success);
  assert.match(refused.errors[0]!.reason, /used twice/);
});

test("a join states either a traced parameter or a loop, and a clamp as a share", (): void => {
  const tree: IAutoMovieConstructionNode = ConstructionShapes.assembly(1, "left");
  assert.ok(tree.type === "join");
  const reasons = (change: Partial<IAutoMovieConstructionJoin>): string[] => {
    const result: ReturnType<typeof admitConstruction> = admitConstruction({ ...tree, ...change });
    return result.success ? [] : result.errors.map((error) => error.reason);
  };
  const loop: IAutoMovieConstructionJoin["loop"] = {
    centre: { station: 0.05, phase: 0 },
    semi: { stationMetres: 0.01, phaseRadians: 0.3 },
    sense: 1,
  };
  assert.deepEqual(reasons({}), []);
  assert.deepEqual(reasons({ clamp: 0.25 }), []);
  assert.deepEqual(reasons({ parameter: undefined, loop }), []);
  for (const change of [{ loop }, { parameter: undefined }]) {
    assert.equal(reasons(change).length, 1);
    assert.match(reasons(change)[0]!, /either a parameter for its traced contact or a loop/);
  }
  for (const clamp of [0, 1, NaN])
    assert.match(reasons({ clamp })[0]!, /is not a share between 0 and 1/);
});

test("a host arch states an integer power of at least two", (): void => {
  const split: IAutoMovieConstructionSplit = ConstructionSplitCompose.split({ lean: 0, compose: null, two: true });
  for (const power of [1, 2.5, NaN]) {
    const result: ReturnType<typeof admitConstruction> = admitConstruction({
      ...split, hostCut: { riseMetres: 0.002, power, originPhase: 0 },
    });
    assert.ok(!result.success);
    assert.match(result.errors[0]!.reason, /host arch power/);
  }
});
