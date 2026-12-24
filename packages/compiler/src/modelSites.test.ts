import { vclose } from "@automovie/config";
import type { IAutoMovieModelDeclaration, IAutoMovieModelReader, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "./index";
import { box } from "./internal/test/box";

/** A chain of two bars that hangs from a hinge and bends at a second one. */
interface IChain {
  readonly id: string;

  /** Where its first hinge lies at rest. */
  readonly at: IAutoMovieVector3;

  /** Lengths of the two bars. */
  readonly lengths: readonly [number, number];

  /** A slide along +Z that carries it. */
  readonly slide?: string;
}

type Joint = NonNullable<IAutoMovieModelDeclaration["joints"]>[number];
type Part = IAutoMovieModelDeclaration["parts"][number];

const bar = (id: string, height: number): Part =>
  ({ id, shape: { type: "box", width: 0.04, height, depth: 0.04 } });

/** Both hinges of a chain turn about +X, and its site lies at its lower end. */
function machine(id: string, chains: readonly IChain[]): IAutoMovieModelDeclaration {
  const slides: readonly string[] = [...new Set(chains.flatMap(({ slide }) => slide ?? []))];
  return {
    ...box(), id, name: id,
    parts: [
      ...slides.map((slide) => bar(slide + "-carriage", 0.1)),
      ...chains.flatMap(({ id, lengths }) => [bar(id + "-upper", lengths[0]), bar(id + "-lower", lengths[1])]),
    ],
    connections: [
      ...slides.map((slide) => ({ parent: { part: null }, child: { part: slide + "-carriage" } })),
      ...chains.flatMap(({ id, at, lengths: [upper, lower] }) => [
        { parent: { part: null, offset: { ...at, y: at.y - upper / 2 } }, child: { part: id + "-upper" } },
        { parent: { part: null, offset: { ...at, y: at.y - upper - lower / 2 } }, child: { part: id + "-lower" } },
      ]),
    ],
    joints: [
      ...slides.map((slide): Joint => ({
        id: slide, kind: "slider", at: { part: null, turn: { y: -90 } }, carries: [slide + "-carriage"], travel: 3,
      })),
      ...chains.flatMap(({ id, at, lengths, slide }): Joint[] => [
        {
          id: id + "-root", kind: "hinge", at: { part: null, offset: at, turn: { z: -90 } },
          carries: [id + "-upper"], travel: 90, reverse: 90, rides: slide ?? null,
        },
        {
          id: id + "-bend", kind: "hinge", at: { part: null, offset: { ...at, y: at.y - lengths[0] }, turn: { z: -90 } },
          carries: [id + "-lower"], travel: 120, reverse: 120, rides: id + "-root",
        },
      ]),
    ],
    sites: chains.map(({ id }) => ({
      id: id + "-end", kind: "surface", at: { part: id + "-lower", align: { y: "min" } }, surface: { type: "point" },
    })),
  };
}

const biped: readonly IChain[] = ["left", "right"].map((id, index) => ({
  id, at: { x: index ? -0.1 : 0.1, y: 0.9, z: 0 }, lengths: [0.45, 0.4],
}));
const quadruped: readonly IChain[] = [[0.2, 0.7], [-0.2, 0.7], [0.2, -0.7], [-0.2, -0.7]].map(([x, z], index) => ({
  id: "leg" + index, at: { x: x!, y: 1.5, z: z! }, lengths: [0.8, 0.6],
}));
const excavator: readonly IChain[] = [{
  id: "boom", at: { x: 0, y: 4, z: 1 }, lengths: [2.5, 1.2], slide: "track",
}];

const placement: IAutoMovieTransform = {
  translation: { x: 10, y: 0, z: -3 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
};

/** Turned about +X by an angle, what hangs straight down goes to -Z. */
function endOf({ at, lengths: [upper, lower] }: IChain, turn: number, bend: number, slid: number): IAutoMovieVector3 {
  const first: number = turn * Math.PI / 180;
  const second: number = first + bend * Math.PI / 180;
  return {
    x: at.x + placement.translation.x,
    y: at.y - upper * Math.cos(first) - lower * Math.cos(second),
    z: at.z + slid - upper * Math.sin(first) - lower * Math.sin(second) + placement.translation.z,
  };
}

test.each([
  ["biped", biped], ["quadruped", quadruped], ["excavator", excavator],
])("the sites of a %s follow its joints, and a prepared reader computes nothing anew", (id, chains): void => {
  let executed: number = 0;
  const compiler = new AutoMovieCompiler({ observe(event) {
    if (event.type === "execute") ++executed;
  } });
  try {
    assert.ok(compiler.add(machine(id, chains)).success);
    const prepared = compiler.model.prepare(id, { tables: ["site"], sites: chains.map((chain) => chain.id + "-end") });
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const reader: IAutoMovieModelReader = prepared.value;
    compiler.close();
    executed = 0;
    // The last pose is the first again, so nothing of the poses between them is kept.
    for (const [turn, bend, slide] of [[0, 0, 0], [30, 0, 0], [-25, 70, 1.5], [0, 0, 0]] as const) {
      const state: Record<string, readonly number[]> = {};
      for (const [index, chain] of chains.entries()) {
        // Each chain has angles of its own, so none can take those of another.
        state[chain.id + "-root"] = [turn + index];
        state[chain.id + "-bend"] = [bend - index];
        if (chain.slide !== undefined) state[chain.slide] = [slide];
      }
      for (const [index, chain] of chains.entries()) {
        const sample = reader.read({ type: "site", id: chain.id + "-end", state, placement });
        if (!sample.success) assert.fail(JSON.stringify(sample.errors));
        const expected: IAutoMovieVector3 = endOf(chain, turn + index, bend - index, chain.slide === undefined ? 0 : slide);
        assert.ok(vclose(sample.value.frame.translation, expected, 1e-9),
          `${chain.id}: ${JSON.stringify(sample.value.frame.translation)} instead of ${JSON.stringify(expected)}`);
      }
    }
    assert.equal(executed, 0);
  } finally {
    compiler.close();
  }
});
