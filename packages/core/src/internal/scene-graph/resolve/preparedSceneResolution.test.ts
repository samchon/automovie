import { AutoMovieGeometrySceneGraphOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieChannelLimit,
  IAutoMovieClip,
  IAutoMovieNode,
  IAutoMovieNodeChannel,
  IAutoMovieResolveInput,
  IAutoMovieResolveOutput,
  IAutoMovieTrack,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveFrame } from "./prepareResolveFrame";
import { prepareSceneComposition } from "./prepareSceneComposition";

const deferPreparation = AutoMovieGeometrySceneGraphOperations.deferPreparation;

test("defers delivery of a prepared value or its original error without retrying either preparation", (): void => {
  let admitted: number = 0;
  let refused: number = 0;
  const failure: Error = new Error("unavailable preparation");
  const ready: () => number = deferPreparation((): number => ++admitted);
  const blocked: () => never = deferPreparation((): never => {
    ++refused;
    throw failure;
  });

  assert.deepEqual([admitted, refused], [1, 1]);
  assert.equal(ready(), 1);
  assert.throws(blocked, (error: unknown): boolean => error === failure);
  assert.equal(ready(), 1);
  assert.throws(blocked, (error: unknown): boolean => error === failure);
  assert.deepEqual([admitted, refused], [1, 1]);
});

test("binds rest matrices once and owns each resolved world even with interleaved local overrides", (): void => {
  let restReads: number = 0;
  const rest = (x: number): IAutoMovieTransform =>
    observedTranslation(x, (): void => {
      ++restReads;
    });
  const compose = prepareSceneComposition([
    node("child", "parent", rest(3)),
    node("parent", null, rest(10)),
  ]);
  const other = prepareSceneComposition([
    node("parent", null, transform(-6)),
    node("child", "parent", transform(1)),
  ]);

  assert.equal(restReads, 2);
  const first: Map<string, number[]> = compose([]);
  assert.deepEqual([...first.keys()], ["parent", "child"]);
  assert.equal(worldX(first, "child"), 13);
  assert.equal(worldX(compose([undefined, transform(20)]), "child"), 23);
  assert.equal(worldX(other([transform(5)]), "child"), 6);
  assert.equal(worldX(compose([transform(-5)]), "child"), 5);

  first.get("parent")![12] = 99;
  first.delete("child");
  const again: Map<string, number[]> = compose([]);
  assert.equal(worldX(again, "parent"), 10);
  assert.equal(worldX(again, "child"), 13);
  assert.equal(restReads, 2);
});

test("refuses duplicate, missing-parent and cyclic identities when binding a scene", (): void => {
  interface IRejectedGraph {
    nodes: IAutoMovieNode[];
    reason: RegExp;
  }
  const rejected: readonly IRejectedGraph[] = [
    {
      nodes: [node("same", null, transform(0)), node("same", null, transform(1))],
      reason: /node id "same" is duplicated/,
    },
    {
      nodes: [node("child", "missing", transform(0))],
      reason: /node "child" references missing parent "missing"/,
    },
    {
      nodes: [node("a", "b", transform(0)), node("b", "a", transform(1))],
      reason: /node parent cycle includes "a"/,
    },
  ];
  for (const { nodes, reason } of rejected)
    assert.throws(() => prepareSceneComposition(nodes), reason);
});

test("uses a valid override without reviving its failed rest transform", (): void => {
  let restAttempts: number = 0;
  const failure: Error = new Error("unreadable rest translation");
  const rest: IAutoMovieTransform = {
    ...transform(0),
    get translation(): IAutoMovieVector3 {
      ++restAttempts;
      throw failure;
    },
  };
  const compose = prepareSceneComposition([node("fragile", null, rest)]);
  assert.equal(restAttempts, 1);
  assert.throws(() => compose([]), (error: unknown): boolean => error === failure);
  assert.equal(worldX(compose([transform(7)]), "fragile"), 7);
  assert.throws(() => compose([]), (error: unknown): boolean => error === failure);
  assert.equal(restAttempts, 1);
});

test("binds clip and limit policy once and preserves exact frames across rewind and independent scenes", (): void => {
  const first: IResolution = resolution(10, 6);
  const second: IResolution = resolution(-5, 4);
  const counts: IPreparationReads = first.counts();
  const otherCounts: IPreparationReads = second.counts();
  assert.equal(counts.rest, 1);
  assert.equal(counts.limits, 1);
  assert(counts.tracks > 0);
  assert.deepEqual(otherCounts, counts);

  const clipped: IAutoMovieResolveOutput = first.read(1.5);
  assert.equal(worldX(clipped.world, "mover"), 16);
  assert.deepEqual(clipped.violations, [
    { channel: "node:mover:translation", component: 0, bound: "max", limit: 6, actual: 7 },
  ]);
  assert.equal(worldX(second.read(1.5).world, "mover"), -1);
  assert.equal(worldX(first.read(0).world, "mover"), 11);
  assert.equal(worldX(second.read(0.5).world, "mover"), -2);
  assert.equal(worldX(first.read(0.5).world, "mover"), 13);

  clipped.world.get("parent")![12] = 99;
  clipped.violations.length = 0;
  const again: IAutoMovieResolveOutput = first.read(1.5);
  assert.equal(worldX(again.world, "parent"), 10);
  assert.equal(worldX(again.world, "mover"), 16);
  assert.equal(again.violations.length, 1);
  assert.deepEqual(first.counts(), counts);
  assert.deepEqual(second.counts(), otherCounts);
});

test("reports a failed clip at read time before a separately prepared scene error", (): void => {
  const failure: Error = new Error("unreadable clip tracks");
  let attempts: number = 0;
  const clip: IAutoMovieClip = {
    id: "broken",
    name: null,
    duration: 1,
    loop: "none",
    get tracks(): IAutoMovieTrack[] {
      ++attempts;
      throw failure;
    },
  };
  const nodes: IAutoMovieNode[] = [
    node("same", null, transform(0)),
    node("same", null, transform(1)),
  ];
  const read = prepareResolveFrame({ nodes, clip, limits: [] });
  const onlyGraph = prepareResolveFrame({ nodes, clip: null, limits: [] });

  assert.equal(attempts, 1);
  assert.throws(() => read(1), (error: unknown): boolean => error === failure);
  assert.throws(() => onlyGraph(1), /node id "same" is duplicated/);
  assert.throws(() => read(0), (error: unknown): boolean => error === failure);
  assert.equal(attempts, 1);
});

test("keeps static subtree rest preparation constant across N=10 vs N=200 shuffled and interleaved frames (#4699)", (): void => {
  const count: number = 64;
  let staticRestReads: number = 0;
  let trackReads: number = 0;
  const nodes: IAutoMovieNode[] = [];
  for (let i: number = 0; i < count; ++i) {
    const id: string = `static-${i}`;
    const parent: string | null = i === 0 ? null : `static-${i - 1}`;
    nodes.push(
      node(
        id,
        parent,
        observedTranslation(1, (): void => {
          ++staticRestReads;
        }),
      ),
    );
  }
  nodes.push(node("mover", "static-63", transform(0)));

  const moverChannel: IAutoMovieNodeChannel = {
    kind: "node",
    node: "mover",
    path: "translation",
  };
  const tracks: IAutoMovieTrack[] = [
    {
      channel: moverChannel,
      times: [0, 10],
      values: [0, 0, 0, 10, 0, 0],
      interpolation: "linear",
    },
    {
      channel: { kind: "pointer", pointer: "/unused", valueType: "scalar" },
      times: [0, 10],
      values: [0, 5],
      interpolation: "linear",
    },
  ];
  const clip: IAutoMovieClip = {
    id: "deep-static",
    name: null,
    duration: 10,
    loop: "none",
    get tracks(): IAutoMovieTrack[] {
      ++trackReads;
      return tracks;
    },
  };

  const first = prepareResolveFrame({ nodes, clip, limits: [] });
  const second = prepareResolveFrame({ nodes, clip, limits: [] });
  const preparedRestReads: number = staticRestReads;
  const preparedTrackReads: number = trackReads;
  // Each of the 64 static nodes is read once per preparation (128 total).
  assert.equal(preparedRestReads, 2 * count);
  assert.ok(preparedTrackReads > 0);

  // Sample N=10 then N=200 frames in repeated, reversed, shuffled and interleaved order.
  for (const samples of [10, 200]) {
    for (let k: number = 0; k < samples; ++k) {
      const idx: number = (k * 37) % samples;
      const t: number = (idx / samples) * 10;
      const outA: IAutoMovieResolveOutput = first(t);
      const outB: IAutoMovieResolveOutput = second(10 - t);
      assert.ok(Math.abs(worldX(outA.world, "static-63") - count) < 1e-12);
      assert.ok(Math.abs(worldX(outA.world, "mover") - (count + t)) < 1e-12);
      assert.ok(Math.abs(worldX(outB.world, "mover") - (count + 10 - t)) < 1e-12);
      // Caller mutation of a returned static world matrix must never corrupt cached rest worlds.
      outA.world.get("static-63")![12] = -999;
    }
  }
  assert.equal(staticRestReads, preparedRestReads);
  assert.equal(trackReads, preparedTrackReads);
  assert.ok(Math.abs(worldX(first(2.5).world, "static-63") - count) < 1e-12);
  assert.ok(Math.abs(worldX(first(2.5).world, "mover") - (count + 2.5)) < 1e-12);
});

interface IPreparationReads {
  rest: number;
  tracks: number;
  limits: number;
}

interface IResolution {
  read(t: number): IAutoMovieResolveOutput;
  counts(): IPreparationReads;
}

function resolution(parentX: number, max: number): IResolution {
  let restReads: number = 0;
  let trackReads: number = 0;
  let limitReads: number = 0;
  const target: IAutoMovieNodeChannel = {
    kind: "node", node: "mover", path: "translation",
  };
  const tracks: IAutoMovieTrack[] = [
    {
      channel: target,
      times: [0, 2],
      values: [1, 0, 0, 9, 0, 0],
      interpolation: "linear",
    },
  ];
  const limits: IAutoMovieChannelLimit[] = [
    { channel: target, min: null, max: [max] },
  ];
  const input: Omit<IAutoMovieResolveInput, "seconds"> = {
    nodes: [
      node("mover", "parent", transform(0)),
      node("parent", null, observedTranslation(parentX, (): void => {
        ++restReads;
      })),
    ],
    clip: {
      id: "slide",
      name: null,
      duration: 2,
      loop: "none",
      get tracks(): IAutoMovieTrack[] {
        ++trackReads;
        return tracks;
      },
    },
    get limits(): IAutoMovieChannelLimit[] {
      ++limitReads;
      return limits;
    },
  };
  return {
    read: prepareResolveFrame(input),
    counts: (): IPreparationReads => ({
      rest: restReads,
      tracks: trackReads,
      limits: limitReads,
    }),
  };
}

function observedTranslation(x: number, read: () => void): IAutoMovieTransform {
  const rest: IAutoMovieTransform = transform(x);
  const value: IAutoMovieVector3 = rest.translation;
  return {
    ...rest,
    get translation(): IAutoMovieVector3 {
      read();
      return value;
    },
  };
}

function transform(x: number): IAutoMovieTransform {
  return {
    translation: { x, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function node(
  id: string,
  parent: string | null,
  rest: IAutoMovieTransform,
): IAutoMovieNode {
  return {
    id,
    parent,
    name: null,
    kind: "group",
    transform: rest,
    mesh: null,
    camera: null,
    light: null,
    skin: null,
  };
}

function worldX(world: ReadonlyMap<string, readonly number[]>, id: string): number {
  const matrix: readonly number[] | undefined = world.get(id);
  assert(matrix, `world matrix for ${id}`);
  return matrix[12]!;
}
