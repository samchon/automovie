import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieModelDeclaration, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "./index";
import { box } from "./internal/test/box";

const location = { file: "attachment.ts", line: 1, column: 1 } as const;

const frame = (translation: Partial<IAutoMovieVector3> = {}): IAutoMovieTransform => ({
  translation: { x: 0, y: 0, z: 0, ...translation }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
});

type Clear = IAutoMovieModelDeclaration.IAttachmentClear;

/**
 * A horse whose back is a ball of half a metre, 1 m up, on a joint that lies along the
 * world's axes turned a quarter about +X. Its tail hangs 2 m behind.
 */
const HORSE: IAutoMovieModelDeclaration = {
  ...box(), id: "horse", physics: { mass: 400, material: "leather" },
  parts: [
    { id: "back", shape: { type: "sphere", radius: 0.5 } },
    { id: "tail", shape: { type: "sphere", radius: 0.1 } },
    { id: "mane", drawn: true, shape: { type: "sphere", radius: 0.9 } },
  ],
  connections: [
    { parent: { part: null, offset: { y: 1 } }, child: { part: "back" } },
    { parent: { part: null, offset: { y: 1, z: -2 } }, child: { part: "tail" } },
  ],
  joints: [{ id: "spine", kind: "hinge", at: { part: null, offset: { y: 1 }, turn: { x: 90 } }, carries: ["back"], travel: 10 }],
};

/** A saddle of a thin box, with a pommel that is only drawn. */
const saddle = (at: IAutoMovieTransform, clear?: Clear): IAutoMovieModelDeclaration => ({
  ...box(), id: "saddle",
  parts: [
    { id: "seat", shape: { type: "box", width: 0.4, height: 0.1, depth: 0.4 } },
    { id: "pommel", drawn: true, shape: { type: "sphere", radius: 0.3 } },
  ],
  attachment: {
    wearer: { type: "reference", target: "model", id: "horse", location }, target: "joint", id: "spine", frame: at,
    ...(clear && { clear }),
  },
});

/** The turn by which the axes of the saddle lie along the world's while the joint is turned. */
const LEVEL: IAutoMovieTransform = { ...frame(), rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } };

/** Up in the world is -Z in the joint, which is turned by a quarter about +X. */
const UP: IAutoMovieVector3 = { x: 0, y: 0, z: -3 };

function withHorse(read: (compiler: AutoMovieCompiler) => void): void {
  const compiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.add(HORSE).success);
    read(compiler);
  } finally {
    compiler.close();
  }
}

function seatOf(value: { model: { parts: readonly { id: string; transform: IAutoMovieTransform | null }[] } }): IAutoMovieVector3 {
  return value.model.parts.find(({ id }) => id === "seat")!.transform!.translation;
}

test("a box mounted by the middle of its bottom stands on the top of a table", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.add({
      ...box(), id: "table", parts: [{ id: "top", shape: { type: "box", width: 1, height: 0.75, depth: 1 } }],
      connections: [{ parent: { part: null }, child: { part: "top", align: { y: "min" } } }],
      sites: [{ id: "plate", at: { part: "top", align: { y: "max" } }, surface: { type: "point" } }],
    }).success);
    const extent = compiler.model.product({
      ...box(), origin: { part: "shape", align: { y: "min" } }, stands: true,
      attachment: { wearer: { type: "reference", target: "model", id: "table", location }, target: "site", id: "plate", frame: frame() },
    }, { type: "restExtent" });
    assert.ok(extent.success, JSON.stringify(extent));
    assert.ok(nclose(extent.value.min.y, 0.75, 1e-12));
    assert.ok(nclose(extent.value.max.y, 2.75, 1e-12));
  } finally {
    compiler.close();
  }
});

test("a saddle comes down on the back that is turned in its joint, from inside of it or from far", (): void => {
  withHorse((compiler) => {
    for (const height of [-0.3, 0, 5]) for (const gap of [0, 0.02]) {
      // Its frame is stated in the joint, whose -Z is up.
      const at: IAutoMovieTransform = { ...LEVEL, translation: { x: 0, y: 0, z: -height } };
      const mounted = compiler.model.compile(saddle(at, { parts: ["back"], toward: UP, gap }));
      assert.ok(mounted.success, JSON.stringify(mounted));
      // The back ends 1.5 m up, and the seat is 0.1 m thick. The drawn pommel meets nothing.
      assert.ok(vclose(seatOf(mounted.value), { x: 0, y: 1.5 + gap + 0.05, z: 0 }, 1e-6), JSON.stringify(seatOf(mounted.value)));
    }
  });
});

test("a mount that states no gap stays where its frame puts it", (): void => {
  withHorse((compiler) => {
    const mounted = compiler.model.compile(saddle(LEVEL));
    assert.ok(mounted.success, JSON.stringify(mounted));
    assert.ok(vclose(seatOf(mounted.value), { x: 0, y: 1, z: 0 }, 1e-12));
  });
});

test("a saddle that meets nothing stays at its frame, and the parts that are there still carry it", (): void => {
  withHorse((compiler) => {
    const missed = compiler.model.compile(saddle(LEVEL, { parts: ["tail"], toward: UP, gap: 0 }));
    assert.ok(!missed.success && missed.value !== null);
    assert.ok(vclose(seatOf(missed.value), { x: 0, y: 1, z: 0 }, 1e-12));
    assert.deepEqual(missed.errors.map(({ segments, reason }) => [segments, /No supporting contact for seat with \["tail"\]/.test(reason)]),
      [[["attachment", "clear"], true]]);
    // The mane is only drawn, and nobody has wings.
    const partly = compiler.model.compile(saddle(LEVEL, { parts: ["mane", "back", "wings"], toward: UP, gap: 0 }));
    assert.ok(!partly.success && partly.value !== null);
    assert.ok(vclose(seatOf(partly.value), { x: 0, y: 1.55, z: 0 }, 1e-6));
    assert.deepEqual(partly.errors.map(({ segments }) => segments), [0, 2].map((i) => ["attachment", "clear", "parts", i]));
  });
});
