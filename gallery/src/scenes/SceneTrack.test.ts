import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom, AutoMovieHumanoidRestFrame } from "@automovie/human";
import type { IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { BakedTake } from "../baked/BakedTake";
import { storedFigureToWorld } from "../checks/readStoredFigure";
import type { ITake } from "../takes/structures/ITake";
import { SceneTrack } from "./SceneTrack";

/** Reads of each track field, counted by getters on the input. */
interface IReads {
  fps: number;
  frames: number;
  duration: number;
  orders: number;
  values: number;
}

/**
 * Three frames at 2 fps ending at 1.25 s, so the last interval is 0.75 s long:
 * frame 0 at 0 s, frame 1 at 0.5 s, frame 2 at 1.25 s. One group, one entry.
 */
function counted(reads: IReads): SceneTrack.ITrack {
  const q: number = 23170; // round(32767 · sin 45°)
  const values: Int16Array = Int16Array.from([
    ...[0, 0, 0, 0, 0, 0, 32767],
    ...[1000, -2000, 500, 0, 0, 0, 32767],
    ...[1500, 0, 0, 0, 0, q, q],
  ]);
  const orders: string[][] = [["frame"]];
  return {
    get fps(): number {
      reads.fps++;
      return 2;
    },
    get frames(): number {
      reads.frames++;
      return 3;
    },
    get duration(): number {
      reads.duration++;
      return 1.25;
    },
    get orders(): string[][] {
      reads.orders++;
      return orders;
    },
    get values(): SceneTrack.Values {
      reads.values++;
      return values;
    },
  };
}

function none(): IReads {
  return { fps: 0, frames: 0, duration: 0, orders: 0, values: 0 };
}

function decode(
  reader: SceneTrack.IReader,
  seconds: number,
): SceneTrack.ITransform {
  const into: SceneTrack.ITransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  reader.seek(seconds);
  reader.read(0, into);
  return into;
}

describe("SceneTrack.prepare", () => {
  test("a declared plant anchors only its own rotating chain through a shortened interval", () => {
    const first = [0, 0, 0, 0, 0, 0, 32767, 1000, 0, 0, 0, 0, 0, 32767];
    const last = [1000, -1000, 0, 0, 0, 23170, 23170, 1000, 0, 0, 0, 0, 0, 32767];
    const bones: ITake.IFigure["bones"] = [
      { bone: "base", parent: null, position: [0, 0, 0], tip: null, radius: 0.04 },
      { bone: "tip", parent: "base", position: [1, 0, 0], tip: null, radius: 0.04 },
    ];
    const figures: ITake.IFigure[] = [
      { subject: "a", body: "test", reflected: true, bones, plants: [{ bone: "tip", start: 0.5, end: 0.875 }] },
      { subject: "b", body: "test", reflected: true, bones, plants: [{ bone: "tip", start: 0.5, end: 0.75 }] },
    ];
    const track: SceneTrack.ITrack = {
      fps: 2, frames: 3, duration: 0.875,
      orders: [["base", "tip"], ["base", "tip"]],
      figures,
      values: Int16Array.from([...first, ...first, ...first, ...first, ...last, ...last]),
    };
    const baked = BakedTake.decode(BakedTake.encode({
      figures, track, props: [], duration: 0.875, reflection: [], timeline: { duration: 0.875, tracks: [] },
    }));
    const reader = SceneTrack.prepare(baked.track);
    for (const t of [0.75, 0.625, 0.6875, 0.75]) {
      const sampled = reader.sample(t);
      assert.deepEqual(SceneTrack.sample(track, t), sampled);
      const [base, tip] = sampled[0]!;
      assert.ok(Math.hypot(tip!.position.x - 1, tip!.position.y) < 1e-12);
      assert.ok(Math.abs(Math.hypot(1 - base!.position.x, base!.position.y) - 1) < 1e-12);
      const free = sampled[1]![1]!.position;
      assert.ok(Math.hypot(free.x - 1, free.y) > 0.2);
    }
  });

  test("a part on a turning deck stays in its place on it between two frames", () => {
    const S: number = SceneTrack.ROTATION_SCALE;
    const quarter: number = Math.round(Math.SQRT1_2 * S);
    // The deck turns a quarter about +Y, seen in the exchanged axes of the figure
    // as a turn the other way. The foot stands a metre along the deck's own X.
    const first: number[] = [0, 0, 0, 0, 0, 0, S, 0, 0, 1000, 0, 0, 0, S, 0, 0, 0, 0, 0, 0, S];
    const last: number[] = [-1000, 0, -1000, 0, 0, 0, S, -1000, 0, 0, 0, 0, 0, S, 0, 0, 0, 0, quarter, 0, quarter];
    const track: SceneTrack.ITrack = {
      fps: 1, frames: 2, orders: [["hips", "leftFoot"], ["frame"]],
      figures: [{
        reflected: true,
        bones: [{ bone: "hips", parent: null }, { bone: "leftFoot", parent: "hips" }],
        plants: [{ bone: "leftFoot", start: 0, end: 1, carrier: { group: 1, bone: "frame" } }],
      }],
      values: Int16Array.from([...first, ...last]),
    };
    const foot: SceneTrack.IPlacement = SceneTrack.sample(track, 0.5)[0]![1]!;
    assert.ok(Math.abs(Math.hypot(foot.position.x, foot.position.z) - 1) < 1e-3);
    assert.ok(Math.abs(foot.position.x + Math.SQRT1_2) < 1e-3);
    assert.ok(Math.abs(foot.position.z - Math.SQRT1_2) < 1e-3);
    assert.throws(() => SceneTrack.prepare({
      ...track, figures: [{ ...track.figures![0]!, plants: [{ bone: "leftFoot", start: 0, end: 1, carrier: { group: 1, bone: "deck" } }] }],
    }));
  });

  test("direct and prepared seeks propagate the same locked parent through an auxiliary joint", () => {
    const row = [
      0, 0, 0, 0, 0, 0, 32767,
      0, 1, 0, 1, 0, 0, 32767,
      0, 2, 0, 1, 0, 0, 32767,
    ];
    const track: SceneTrack.ITrack = {
      fps: 2, frames: 3, duration: 0.875,
      orders: [["root", "hinge", "link"]],
      figures: [{ reflected: true, bones: [
        { bone: "root", parent: null },
        { bone: "hinge", parent: "root", constraint: { flexion: null, abduction: null, twist: null } },
        { bone: "link", parent: "hinge" },
      ] }],
      values: Int16Array.from([...row, ...row, ...row]),
    };
    const reader = SceneTrack.prepare(track);
    for (const t of [0.875, 0, 0.5, 0.25, 0.5]) {
      const direct = SceneTrack.sample(track, t);
      assert.deepEqual(direct, reader.sample(t));
      assert.ok(Math.abs(direct[0]![2]!.rotation.x) < 1e-12);
    }
  });

  test("reads each track field once at preparation and none while seeking", () => {
    const reads: IReads = none();
    const reader: SceneTrack.IReader = SceneTrack.prepare(counted(reads));
    assert.deepEqual(reads, {
      fps: 1,
      frames: 1,
      duration: 1,
      orders: 1,
      values: 1,
    });

    // Repeated, reversed, shuffled and interleaved seeks.
    const into: SceneTrack.ITransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    for (const seconds of [0, 0.25, 0.25, 1.25, 0.875, 0.5, -1, 9, 0.1, 1])
      for (let repeat: number = 0; repeat < 3; repeat++) {
        reader.seek(seconds);
        reader.read(0, into);
      }
    assert.deepEqual(reads, {
      fps: 1,
      frames: 1,
      duration: 1,
      orders: 1,
      values: 1,
    });
  });

  test("holds the first frame before the film and at its start, with positive zeros", () => {
    const reader: SceneTrack.IReader = SceneTrack.prepare(counted(none()));
    for (const seconds of [-1, 0]) {
      const read: SceneTrack.ITransform = decode(reader, seconds);
      assert.deepEqual(read.position, { x: 0, y: 0, z: 0 });
      assert.deepEqual(read.rotation, { x: 0, y: 0, z: 0, w: 1 });
    }
  });

  test("interpolates a full interval linearly in millimetres", () => {
    const read: SceneTrack.ITransform = decode(
      SceneTrack.prepare(counted(none())),
      0.25,
    );
    // Frame 0.5: half of (1000, -2000, 500) mm.
    assert.deepEqual(read.position, { x: 0.5, y: -1, z: 0.25 });
    assert.deepEqual(read.rotation, { x: 0, y: 0, z: 0, w: 1 });
  });

  test("stretches the shortened last interval to the exact end", () => {
    const reader: SceneTrack.IReader = SceneTrack.prepare(counted(none()));
    // 0.875 s lies half way through the last interval [0.5, 1.25].
    const middle: SceneTrack.ITransform = decode(reader, 0.875);
    assert.deepEqual(middle.position, { x: 1.25, y: -1, z: 0.25 });
    // Half way from the identity to a 90° turn about z is a 45° turn.
    const half: number = Math.PI / 8;
    assert.ok(Math.abs(middle.rotation.z - Math.sin(half)) < 1e-4);
    assert.ok(Math.abs(middle.rotation.w - Math.cos(half)) < 1e-4);
    assert.ok(
      Math.abs(Math.hypot(middle.rotation.x, middle.rotation.y, middle.rotation.z, middle.rotation.w) - 1) < 1e-15,
      "a unit quaternion",
    );

    for (const seconds of [1.25, 9]) {
      const end: SceneTrack.ITransform = decode(reader, seconds);
      assert.deepEqual(end.position, { x: 1.5, y: 0, z: 0 });
      assert.equal(end.rotation.z, end.rotation.w);
      assert.ok(Math.abs(end.rotation.w - Math.SQRT1_2) < 1e-15);
    }
  });

  test("decodes the same bits for a second however it is reached", () => {
    const reader: SceneTrack.IReader = SceneTrack.prepare(counted(none()));
    const first: SceneTrack.ITransform = decode(reader, 0.875);
    const expected: SceneTrack.ITransform = first;
    for (const before of [1.25, 0, 0.3, 0.875, -2]) {
      decode(reader, before);
      const again: SceneTrack.ITransform = decode(reader, 0.875);
      assert.deepEqual(again, expected);
    }
  });

  test("keeps each reader's cursor apart when readers interleave", () => {
    const track: SceneTrack.ITrack = counted(none());
    const early: SceneTrack.IReader = SceneTrack.prepare(track);
    const late: SceneTrack.IReader = SceneTrack.prepare(track);
    early.seek(0.25);
    late.seek(1.25);
    const into: SceneTrack.ITransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    early.read(0, into);
    assert.deepEqual(into.position, { x: 0.5, y: -1, z: 0.25 });
    late.read(0, into);
    assert.deepEqual(into.position, { x: 1.5, y: 0, z: 0 });
  });

  test("clamps a fixed-rate track to its frames", () => {
    const values: Int16Array = Int16Array.from([
      ...[0, 0, 0, 0, 0, 0, 32767],
      ...[2000, 0, 0, 0, 0, 0, 32767],
    ]);
    const reader: SceneTrack.IReader = SceneTrack.prepare({
      fps: 4,
      frames: 2,
      orders: [["frame"]],
      values,
    });
    assert.deepEqual(decode(reader, 0.125).position, { x: 1, y: 0, z: 0 });
    assert.deepEqual(decode(reader, 3).position, { x: 2, y: 0, z: 0 });
  });
});

/** A translated quarter turn of a 300 mm arm and a 200 mm forearm. */
function turningArm(): ITake {
  const figures: ITake.IFigure[] = [{
    subject: "actor",
    body: "test",
    reflected: true,
    bones: [
      { bone: "upper", parent: "absent", position: [0, 0, 0], tip: null, radius: 0.04 },
      { bone: "lower", parent: "upper", position: [0.3, 0, 0], tip: null, radius: 0.03 },
      { bone: "hand", parent: "lower", position: [0.5, 0, 0], tip: null, radius: 0.02 },
    ],
  }];
  const q: number = 23170;
  return {
    duration: 0.75,
    figures,
    reflection: [],
    timeline: { duration: 0.75, tracks: [] },
    props: ["stand"],
    track: {
      figures, duration: 0.75, fps: 1, frames: 2,
      orders: [["hand", "upper", "lower"], ["frame"]],
      values: Int32Array.from([
        40500, 0, 0, 0, 0, 0, 32767,
        40000, 0, 0, 0, 0, 0, 32767,
        40300, 0, 0, 0, 0, 0, 32767,
        0, 0, 0, 0, 0, 0, 32767,
        41000, 500, 0, 0, 0, q, q,
        41000, 0, 0, 0, 0, -q, -q,
        41000, 300, 0, 0, 0, q, q,
        1000, 0, 0, 0, 0, q, q,
      ]),
    },
  };
}

describe("articulated playback", () => {
  test("a 12 Hz carry follows the turning hand only between closure and release", (): void => {
    const take: ITake = turningArm();
    const dt: number = 1 / 12;
    const q: number = 23170;
    const left = { x: 0.6, y: 0, z: 0 };
    const top = { x: 0, y: 0.6, z: 0 };
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const turned = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    take.duration = 3 * dt;
    take.track = {
      figures: take.figures, orders: take.track.orders, fps: 12, frames: 4,
      duration: take.duration,
      // The hand turns through 90 degrees between keys 1 and 2. Before
      // closure the prop waits on the table. It flies right after release.
      values: Int16Array.from([
        0, 500, 0, 0, 0, q, q, 0, 0, 0, 0, 0, q, q, 0, 300, 0, 0, 0, q, q,
        600, 0, 0, 0, 0, 0, 32767,
        500, 0, 0, 0, 0, 0, 32767, 0, 0, 0, 0, 0, 0, 32767, 300, 0, 0, 0, 0, 0, 32767,
        600, 0, 0, 0, 0, 0, 32767,
        0, 500, 0, 0, 0, q, q, 0, 0, 0, 0, 0, q, q, 0, 300, 0, 0, 0, q, q,
        0, 600, 0, 0, 0, q, q,
        500, 0, 0, 0, 0, 0, 32767, 0, 0, 0, 0, 0, 0, 32767, 300, 0, 0, 0, 0, 0, 32767,
        400, 600, 0, 0, 0, q, q,
      ]),
    };
    const chord = SceneTrack.sample(take.track, 1.5 * dt)[1]![0]!.position;
    assert.ok(0.6 - Math.hypot(chord.x, chord.y) > 0.17);
    take.track.attachments = [{
      group: 1, figure: 0, bone: "hand", start: dt, end: 2 * dt,
      local: { position: { x: 0.1, y: 0, z: 0 }, rotation: identity },
      closed: { position: left, rotation: identity },
      released: { position: top, rotation: turned },
    }];
    for (const track of [take.track, BakedTake.decode(BakedTake.encode(take)).track]) {
      const reader = SceneTrack.prepare(track);
      // The diagonal support of the prop's arc exceeds both stored ends
      // and the hand arc. Include the independent flight endpoint below.
      let support: number = 0;
      reader.sweep(({ x, y }, padding) => {
        support = Math.max(support, (x + y + 2 * padding) / Math.SQRT2);
      });
      assert.ok(support >= 0.6);
      for (const k of [1.5, 2.5, 0.5, 1.25, 1.75, 1.5]) {
        const groups = reader.sample(k * dt);
        const prop = groups[1]![0]!;
        assert.deepEqual(SceneTrack.sample(track, k * dt)[1]![0], prop);
        if (k < 1) assert.deepEqual(prop.position, left);
        else if (k > 2) {
          assert.equal(prop.position.y, top.y);
          assert.equal(prop.position.x, 0.2);
        } else {
          const hand = groups[0]![0]!;
          const angle: number = (k - 1) * Math.PI / 2;
          // Identical quantized components give exactly a quarter turn.
          // Only binary64 operations separate this oracle and the decoder.
          assert.ok(Math.abs(prop.position.x - hand.position.x - 0.1 * Math.cos(angle)) < 32 * Number.EPSILON);
          assert.ok(Math.abs(prop.position.y - hand.position.y - 0.1 * Math.sin(angle)) < 32 * Number.EPSILON);
          assert.deepEqual(prop.rotation, hand.rotation);
        }
      }
    }
  });

  test("a reflected hand carries a changing offset only inside a partial frame", () => {
    const take = turningArm();
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const frame = (z: number) => ({ position: { x: 0, y: 0, z }, rotation: identity });
    // A fixed displayed hand 300 mm along +X lies along world +Z.
    // Its +90 degree display turn about Z is a -90 degree turn about X.
    const q: number = 23170;
    const track: SceneTrack.ITrack = {
      figures: take.figures, orders: [["hand"], ["frame"]], fps: 12, frames: 2,
      values: Int16Array.from([
        300, 0, 0, 0, 0, q, q, 0, 0, 0, 0, 0, 0, 32767,
        300, 0, 0, 0, 0, q, q, 0, 0, 600, 0, 0, 0, 32767,
      ]),
      attachments: [{
        group: 1, figure: 0, bone: "hand", reflected: true,
        start: 1 / 48, end: 3 / 48,
        local: frame(0.1), final: frame(0.3),
        closed: { position: { x: 0, y: 0.1, z: 0.3 }, rotation: identity },
        released: { position: { x: 0, y: 0.3, z: 0.3 }, rotation: identity },
      }],
    };
    const reader = SceneTrack.prepare(track);
    for (const [at, y, z] of [[4, 0.2, 0.3], [7, 0.15, 0.45], [1, 0.05, 0.15], [2, 0.1, 0.3]] as const) {
      const prop = reader.sample(at / 96)[1]![0]!;
      // Reflection and two normalized binary64 quaternion products.
      assert.ok(Math.hypot(prop.position.x, prop.position.y - y, prop.position.z - z) < 32 * Number.EPSILON);
      if (at === 4) assert.equal(prop.rotation.x, -prop.rotation.w);
    }
  });
  test("visits world points in metres while reads keep the selected pose", (): void => {
    const reader: SceneTrack.IPrepared = SceneTrack.prepare(turningArm().track);
    const held: SceneTrack.ITransform = decode(reader, 0.375);
    let apex: number = 0;
    reader.sweep((point: Readonly<SceneTrack.ITransform["position"]>, padding: number): void => {
      // The hand turns a quarter circle of radius 0.5 m above the x axis.
      assert.ok(point.x >= 40 && point.x <= 41.5);
      assert.ok(padding > 0 && padding <= 0.0005);
      apex = Math.max(apex, point.y);
      reader.read(0, held);
      assert.ok(Math.abs(held.position.y - Math.SQRT1_2 / 2) < 1e-12);
    });
    assert.ok(Math.abs(apex - 0.5) < 1e-12);
  });

  /** One part that turns 120 degrees about a diagonal of its axes in a second, from rest. */
  function diagonalTurn(bone: SceneTrack.IBone, signs: readonly number[]): SceneTrack.ITransform["rotation"] {
    const half: number = 16384;
    return SceneTrack.sample({
      fps: 1, frames: 2, orders: [["body", bone.bone]],
      figures: [{ reflected: false, bones: [{ bone: "body", parent: null }, bone] }],
      values: Int16Array.from([
        0, 0, 0, 0, 0, 0, 32767, 100, 0, 0, 0, 0, 0, 32767,
        0, 0, 0, 0, 0, 0, 32767, 100, 0, 0, ...signs.map((sign) => sign * half), half,
      ]),
    }, 0.5)[0]![1]!.rotation;
  }
  const DIAGONALS: readonly (readonly [number, number, number])[] = [-1, 1].flatMap((x) =>
    [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z] as const)));

  test("a part without a stated joint turns freely, whatever its name", (): void => {
    // A quarter turn about each of two axes is a turn of 120 degrees about a
    // diagonal, so the free turn is 60 degrees about that diagonal half way.
    for (const name of ["leftHand", "leftLowerArm", "head", "lid"])
      for (const signs of DIAGONALS) {
        const { x, y, z, w } = diagonalTurn({ bone: name, parent: "body" }, signs);
        const side: number = 0.5 / Math.sqrt(3);
        [x, y, z].forEach((value, i) => assert.ok(Math.abs(value - side * signs[i]!) < 1e-12, `${name} ${signs.join()}`));
        assert.ok(Math.abs(w - Math.cos(Math.PI / 6)) < 1e-12);
      }
  });

  test("a part turns within the joint that its figure states, whatever its name", (): void => {
    const bone: SceneTrack.IBone = {
      bone: "lid", parent: "body",
      axes: {
        flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 1, z: 0 }, twist: { x: 0, y: 0, z: 1 },
        rotationOrder: "flexion-abduction-twist",
      },
      constraint: { flexion: { min: -90, max: 90 }, abduction: { min: -90, max: 90 }, twist: null },
    };
    // The end is a quarter turn about X and then one about the turned Y. Half
    // way each has turned 45 degrees, and nothing has turned about Z.
    const s: number = Math.sin(Math.PI / 8);
    const c: number = Math.cos(Math.PI / 8);
    const turned = diagonalTurn(bone, [1, 1, 1]);
    const expected = { x: s * c, y: c * s, z: s * s, w: c * c };
    for (const key of ["x", "y", "z", "w"] as const)
      assert.ok(Math.abs(turned[key] - expected[key]) < 1e-12, key);
  });

  test("binds the hierarchy once and keeps the cursor through a bounds visit", (): void => {
    const { track, figures }: ITake = turningArm();
    let reads: number = 0;
    track.figures = [{
      reflected: true,
      get bones(): ITake.IFigure["bones"] {
        reads++;
        return figures[0]!.bones;
      },
    }];
    const reader: SceneTrack.IPrepared = SceneTrack.prepare(track);
    assert.equal(reads, 1);
    const held: SceneTrack.ITransform = decode(reader, 0.375);
    reader.sweep((): void => {});
    reader.read(0, held);
    assert.ok(Math.abs(held.position.y - Math.SQRT1_2 / 2) < 1e-12);
    for (const t of [0.75, 0.25, 0, 0.25, 0.6]) reader.sample(t);
    assert.equal(reads, 1);
  });

  for (const baked of [false, true])
    test(`keeps translated links at a constant radius with shuffled rows (${baked ? "baked" : "live"})`, (): void => {
      const source: ITake = turningArm();
      const track: SceneTrack.ITrack = baked
        ? BakedTake.decode(BakedTake.encode(source)).track
        : source.track;
      const reader: SceneTrack.IReader = SceneTrack.prepare(track);
      for (const t of [0.5, 1, 0.25, 0, 0.5]) {
        const seconds: number = t * source.duration;
        const hand: SceneTrack.ITransform = decode(reader, seconds);
        const angle: number = t * Math.PI / 2;
        // Both 90° quaternion components round identically, so only double
        // precision error remains in the direction of the two collinear links.
        assert.ok(Math.abs(hand.position.y - 0.5 * Math.sin(angle)) < 1e-12, String(hand.position.y));
        assert.ok(Math.abs(hand.position.x - (40 + t + 0.5 * Math.cos(angle))) < 1e-12);
        const groups: SceneTrack.IPlacement[][] = SceneTrack.sample(track, seconds);
        assert.ok(Math.abs(groups[0]![2]!.position.y - 0.3 * Math.sin(angle)) < 1e-12);
        assert.ok(Math.abs(groups[1]![0]!.position.x - t) < 1e-12);
      }
    });

  test("keeps half turns independent of quaternion signs and of adjacent figures", (): void => {
    const figures: ITake.IFigure[] = turningArm().figures;
    const reader: SceneTrack.IReader = SceneTrack.prepare({
      fps: 1, frames: 2,
      figures: [figures[0]!, figures[0]!],
      orders: [["lower", "upper"], ["lower", "upper"]],
      values: Int16Array.from([
        300, 0, 0, 0, 0, 0, 32767, 0, 0, 0, 0, 0, 0, 32767,
        1300, 0, 0, 0, 0, 0, 32767, 1000, 0, 0, 0, 0, 0, 32767,
        -300, 0, 0, 0, 0, 32767, 0, 0, 0, 0, 0, 0, 32767, 0,
        700, 0, 0, 0, 0, -32767, 0, 1000, 0, 0, 0, 0, -32767, 0,
      ]),
    });
    const first: SceneTrack.ITransform = decode(reader, 0.5);
    assert.ok(Math.abs(first.position.y - 0.3) < 1e-12);
    reader.read(reader.offsets[1]!, first);
    assert.ok(Math.abs(first.position.y - 0.3) < 1e-12);
    assert.ok(Math.abs(first.position.x - 1) < 1e-12);
  });
});

describe("SceneTrack.record", () => {
  test("reads each timestamp once and ends at the last complete row", () => {
    const times: number[] = [0, 0.5, 0.625];
    for (const refused of [0, 2, 3]) {
      const reads: number[] = [];
      const samples: number[] = [];
      const { packed, end } = SceneTrack.record(3, (frame, seconds) => {
        samples.push(seconds);
        return [[{
          bone: "frame", position: { x: frame === refused ? 3_000_000 : 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        }]];
      }, {
        subjects: ["cart"],
        time(frame: number): number {
          reads.push(frame);
          return times[frame]!;
        },
      }, [], refused === 2);
      assert.deepEqual(reads, refused === 0 ? [0] : [0, 1, 2]);
      assert.deepEqual(samples, refused === 0 ? [0] : times);
      assert.equal(packed.success, refused === 3);
      if (!packed.success) assert.equal(packed.errors[0]?.location?.filmTime, times[refused]);
      assert.equal(end, refused === 0 ? 0 : refused === 2 ? 0.5 : 0.625);
    }
  });

  test("packs a reusable pose before the next sample and widens without losing earlier groups", () => {
    const pose: SceneTrack.IPlacement[][] = ["hips", "frame"].map((bone) => [{
      bone, position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    }]);
    const reads: number[] = [];
    const { orders, packed } = SceneTrack.record(3, (frame) => {
      reads.push(frame);
      pose[0]![0]!.position.x = frame + 1;
      pose[1]![0]!.position.z = -20 * frame;
      return pose;
    }, { subjects: ["walker", "cart"], time: (frame) => frame / 2 }, [["hips"]], true);
    assert.deepEqual(reads, [0, 1, 2]);
    assert.deepEqual(orders, [["hips"], ["frame"]]);
    assert(packed.success && packed.value.values instanceof Int32Array);
    assert.deepEqual([...packed.value.values], [
      1000, 0, 0, 0, 0, 0, 32767, 0, 0, 0, 0, 0, 0, 32767,
      2000, 0, 0, 0, 0, 0, 32767, 0, 0, -20000, 0, 0, 0, 32767,
      3000, 0, 0, 0, 0, 0, 32767, 0, 0, -40000, 0, 0, 0, 32767,
    ]);
  });

  test("stops sampling at a refused prop and retains only complete frames", () => {
    const reads: number[] = [];
    const { packed, packedMs } = SceneTrack.record(5, (frame) => {
      reads.push(frame);
      return [[{
        bone: "frame", position: { x: 0, y: frame * 3_000_000, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      }]];
    }, { subjects: ["cart"], time: (frame) => frame / 4 }, [], false);
    assert.deepEqual(reads, [0, 1]);
    assert.equal(packedMs, 0);
    assert(!packed.success && packed.value !== null);
    assert.equal(packed.value.frames, 1);
    assert.deepEqual([...packed.value.values], [0, 0, 0, 0, 0, 0, 32767]);
    assert.equal(packed.errors[0]?.location?.subject, "cart");
    assert.equal(packed.errors[0]?.location?.filmTime, 0.25);
  });

  test("keeps the frames before the one its reader cannot give, and names no fault of its own", () => {
    for (const last of [0, 2]) {
      const reads: number[] = [];
      const { orders, packed, end } = SceneTrack.record(4, (frame) => {
        reads.push(frame);
        return frame === last ? null : [[{
          bone: "frame", position: { x: frame, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        }]];
      }, { subjects: ["cart"], time: (frame) => frame / 4 }, [], false);
      assert.deepEqual(reads, last === 0 ? [0] : [0, 1, 2]);
      assert.deepEqual(orders, last === 0 ? [] : [["frame"]]);
      assert(!packed.success);
      assert.deepEqual(packed.errors, []);
      assert.equal(packed.value?.frames ?? null, last === 0 ? null : 2);
      assert.equal(end, last === 0 ? 0 : 0.25);
    }
  });
});

describe("SceneTrack.encode", () => {
  test("widens to 32-bit values past ±32.767 m and decodes the stored millimetre", () => {
    function track(x: number): SceneTrack.ITrack {
      const orders: string[][] = [["frame"]];
      const encoded = SceneTrack.encode(
        [[[{ bone: "frame", position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: -1 } }]]],
        orders,
      );
      assert(encoded.success);
      return {
        fps: 1,
        frames: 1,
        orders,
        values: encoded.value.values,
      };
    }
    const compact: SceneTrack.ITrack = track(32.767);
    assert.ok(compact.values instanceof Int16Array);
    assert.deepEqual(decode(SceneTrack.prepare(compact), 0).position, { x: 32.767, y: 0, z: 0 });

    const wide: SceneTrack.ITrack = track(-32.768);
    assert.ok(wide.values instanceof Int32Array);
    assert.deepEqual(decode(SceneTrack.prepare(wide), 0).position, { x: -32.768, y: 0, z: 0 });
    // q and -q are one rotation; the stored one has w ≥ 0.
    assert.deepEqual(decode(SceneTrack.prepare(wide), 0).rotation, { x: 0, y: 0, z: 0, w: 1 });
  });

  test("returns only complete frames when a later coordinate cannot be packed", () => {
    const frame = (x: number): SceneTrack.IPlacement[][] => [[{
      bone: "frame", position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    }]];
    const outcome = SceneTrack.encode([frame(1), frame(2), frame(3_000_000)], [["frame"]], {
      subjects: ["object"], time: (index) => index / 2,
    });
    assert(!outcome.success && outcome.value !== null);
    assert.equal(outcome.value.frames, 2);
    assert.equal(outcome.value.values.length, 2 * SceneTrack.STRIDE);
    assert.equal(outcome.value.values[SceneTrack.STRIDE], 2 * SceneTrack.POSITION_SCALE);
    assert.equal(outcome.errors[0]?.path, "track.frames[2].groups[0].frame.position.x");
    assert.deepEqual(outcome.errors[0]?.location, {
      subject: "object", filmTime: 1, point: { x: 3_000_000, y: 0, z: 0 },
    });
    const refused = SceneTrack.encode([frame(NaN)], [["frame"]]);
    assert(!refused.success && refused.value === null);
  });

  test("refuses a frame whose entries differ from the group's order", () => {
    assert.throws(
      () =>
        SceneTrack.encode(
          [[[{ bone: "hips", position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }]]],
          [["frame"]],
        ),
      /other entries than its order/,
    );
  });
});

describe("constrained Human arm/hand playback interpolation", () => {
  const decomposeForearm = AutoMovieGeometryKinematicsOperations.prepareDecomposeJointRotation(
    AutoMovieGeometryHumanoidJointAxes.rightLowerArm,
    AutoMovieHumanoidRestFrame.rightLowerArm,
    { bone: "rightLowerArm", constraint: { flexion: { min: 0, max: 150 }, abduction: null, twist: { min: -90, max: 90 } } },
  );
  const decomposeHand = AutoMovieGeometryKinematicsOperations.prepareDecomposeJointRotation(
    AutoMovieGeometryHumanoidJointAxes.rightHand,
    AutoMovieHumanoidRestFrame.rightHand,
    { bone: "rightHand", constraint: { flexion: { min: -80, max: 70 }, abduction: { min: -30, max: 20 }, twist: null } },
  );
  const resolveRightArm = AutoMovieGeometryKinematicsOperations.prepareResolvePose(
    {
      id: "right-arm-test",
      bones: [
        {
          bone: "rightUpperArm",
          parent: null,
          rest: { translation: { x: 0, y: 1.3, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
          constraint: null,
        },
        {
          bone: "rightLowerArm",
          parent: "rightUpperArm",
          rest: { translation: { x: -0.28, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
          constraint: null,
        },
        {
          bone: "rightHand",
          parent: "rightLowerArm",
          rest: { translation: { x: -0.24, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
          constraint: null,
        },
        {
          bone: "rightIndexProximal",
          parent: "rightHand",
          rest: { translation: { x: -0.08, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
          constraint: null,
        },
      ],
    },
    AutoMovieGeometryHumanoidJointAxes,
    AutoMovieHumanoidRestFrame,
  );

  function worldToDisplay(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
    return { x: -q.z, y: -q.y, z: -q.x, w: q.w };
  }

  function buildRightArmTrack(
    frames: readonly {
      upper: { flexion: number; abduction: number; twist: number };
      lower: { flexion: number; abduction: number; twist: number };
      hand: { flexion: number; abduction: number; twist: number };
      fingerFlex?: number;
    }[],
    withAttachment = false,
  ): SceneTrack.ITrack {
    const joint = (bone: "rightUpperArm" | "rightLowerArm" | "rightHand" | "rightIndexProximal"): SceneTrack.IJoint => ({
      axes: AutoMovieGeometryHumanoidJointAxes[bone],
      constraint: AutoMovieHumanDefaultHumanoidRom[bone],
    });
    const bones: SceneTrack.IFigure["bones"] = [
      { bone: "rightUpperArm", parent: null, ...joint("rightUpperArm") },
      { bone: "rightLowerArm", parent: "rightUpperArm", ...joint("rightLowerArm") },
      { bone: "rightHand", parent: "rightLowerArm", ...joint("rightHand") },
      { bone: "rightIndexProximal", parent: "rightHand", ...joint("rightIndexProximal") },
    ];
    const order: string[] = bones.map(({ bone }) => bone);
    const toDisp = (p: { x: number; y: number; z: number }) => ({ x: p.z, y: p.y, z: p.x });
    const placements: SceneTrack.IPlacement[][][] = frames.map((f) => {
      const resolved = resolveRightArm({
        skeleton: "right-arm-test",
        root: null,
        joints: [
          { bone: "rightUpperArm", ...f.upper },
          { bone: "rightLowerArm", ...f.lower },
          { bone: "rightHand", ...f.hand },
          { bone: "rightIndexProximal", flexion: f.fingerFlex ?? 0, abduction: 0, twist: 0 },
        ],
      });
      const fig: SceneTrack.IPlacement[] = resolved.map((b) => ({
        bone: b.bone,
        position: toDisp(b.worldPosition),
        rotation: worldToDisplay(b.worldRotation),
      }));
      if (!withAttachment) return [fig];
      const hand = resolved.find(({ bone }) => bone === "rightHand")!;
      const propPos = AutoMovieGeometryQuaternion.rotateVector(hand.worldRotation, { x: -0.05, y: 0, z: 0 });
      return [fig, [{
        bone: "frame",
        position: {
          x: hand.worldPosition.x + propPos.x,
          y: hand.worldPosition.y + propPos.y,
          z: hand.worldPosition.z + propPos.z,
        },
        rotation: hand.worldRotation,
      }]];
    });
    const orders: string[][] = withAttachment ? [order, ["frame"]] : [order];
    const encoded = SceneTrack.encode(placements, orders);
    assert(encoded.success);
    const dt: number = 1 / 12;
    const track: SceneTrack.ITrack = {
      fps: 12,
      frames: frames.length,
      duration: (frames.length - 1) * dt,
      figures: [{ reflected: true, bones }],
      orders,
      values: encoded.value.values,
    };
    if (withAttachment) {
      const closed = placements[0]![1]![0]!;
      const released = placements[frames.length - 1]![1]![0]!;
      track.attachments = [{
        group: 1,
        figure: 0,
        bone: "rightHand",
        reflected: true,
        start: 0,
        end: (frames.length - 1) * dt,
        local: { position: { x: -0.05, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        closed: { position: closed.position, rotation: closed.rotation },
        released: { position: released.position, rotation: released.rotation },
      }];
    }
    return track;
  }

  function readLocal(group: readonly SceneTrack.IPlacement[], parentName: string, childName: string): IAutoMovieQuaternion {
    const p = storedFigureToWorld(group.find(({ bone }) => bone === parentName)!).rotation;
    const c = storedFigureToWorld(group.find(({ bone }) => bone === childName)!).rotation;
    return AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.inverse(p), c);
  }

  test("keeps zero elbow abduction and wrist twist across a 12 Hz 90-degree singularity crossing and exact 90-degree key", () => {
    const track: SceneTrack.ITrack = buildRightArmTrack([
      { upper: { flexion: 21.7, abduction: 12.8, twist: -39.9 }, lower: { flexion: 95.5, abduction: 0, twist: 73.3 }, hand: { flexion: 44.9, abduction: -25, twist: 0 }, fingerFlex: 12 },
      { upper: { flexion: 29.0, abduction: 12.1, twist: -40.5 }, lower: { flexion: 87.1, abduction: 0, twist: 67.8 }, hand: { flexion: 42.1, abduction: -28, twist: 0 }, fingerFlex: 20 },
      { upper: { flexion: 25.0, abduction: 14.0, twist: -40.0 }, lower: { flexion: 90.0, abduction: 0, twist: 70.0 }, hand: { flexion: 40.0, abduction: -20, twist: 0 }, fingerFlex: 15 },
    ]);
    const reader: SceneTrack.IPrepared = SceneTrack.prepare(track);
    const dt: number = 1 / 12;
    // Include exact 90° crossing (u ≈ 0.6548), exact 90° keyframe (2*dt), and shuffled seeks.
    for (const u of [0.6547619, 2, 0, 0.5, 1, 1.5, 0.25, 0.6576, 1.999]) {
      const sec: number = u * dt;
      const sampled = reader.sample(sec)[0]!;
      const oneShot = SceneTrack.sample(track, sec)[0]!;
      assert.deepEqual(oneShot, sampled, `one-shot matches prepared reader at u=${u}`);
      const elbow = decomposeForearm(readLocal(sampled, "rightUpperArm", "rightLowerArm"));
      const wrist = decomposeHand(readLocal(sampled, "rightLowerArm", "rightHand"));
      const finger = decomposeHand(readLocal(sampled, "rightHand", "rightIndexProximal"));
      assert.ok(Math.abs(elbow.abduction) < 1e-6, `elbow abduction ${elbow.abduction} at u=${u}`);
      assert.ok(Math.abs(wrist.twist) < 1e-6, `wrist twist ${wrist.twist} at u=${u}`);
      assert.ok(Math.abs(finger.twist) < 1e-6, `finger twist ${finger.twist} at u=${u}`);
    }
    // Linear clinical path verification at midpoint u = 0.5 of first interval.
    const midElbow = decomposeForearm(readLocal(reader.sample(0.5 * dt)[0]!, "rightUpperArm", "rightLowerArm"));
    assert.ok(Math.abs(midElbow.flexion - 91.3) < 0.05, `midpoint flexion ${midElbow.flexion}`);
    assert.ok(Math.abs(midElbow.twist - 70.55) < 0.05, `midpoint twist ${midElbow.twist}`);
  });

  test("preserves held-prop attachment contact fidelity and sweep bounds across ordinary turning arm motion", () => {
    const track: SceneTrack.ITrack = buildRightArmTrack([
      { upper: { flexion: 5, abduction: 10, twist: 0 }, lower: { flexion: 20, abduction: 0, twist: 10 }, hand: { flexion: 5, abduction: 0, twist: 0 } },
      { upper: { flexion: 55, abduction: 25, twist: -35 }, lower: { flexion: 115, abduction: 0, twist: 65 }, hand: { flexion: 30, abduction: -15, twist: 0 } },
    ], true);
    const reader: SceneTrack.IPrepared = SceneTrack.prepare(track);
    const dt: number = 1 / 12;
    for (const u of [0.5, 0.25, 0.75, 0, 1]) {
      const [figure, propGroup] = reader.sample(u * dt);
      const handWorld = storedFigureToWorld(figure!.find(({ bone }) => bone === "rightHand")!);
      const prop = propGroup![0]!;
      const expectedOffset = AutoMovieGeometryQuaternion.rotateVector(handWorld.rotation, { x: -0.05, y: 0, z: 0 });
      const err = Math.hypot(
        prop.position.x - (handWorld.position.x + expectedOffset.x),
        prop.position.y - (handWorld.position.y + expectedOffset.y),
        prop.position.z - (handWorld.position.z + expectedOffset.z),
      );
      const limit: number = u === 0 || u === 1 ? 0.001 : 1e-12;
      assert.ok(err < limit, `attachment offset drift ${err} m at u=${u}`);
      const elbow = decomposeForearm(readLocal(figure!, "rightUpperArm", "rightLowerArm"));
      const wrist = decomposeHand(readLocal(figure!, "rightLowerArm", "rightHand"));
      assert.ok(Math.abs(elbow.abduction) < 1e-6, `ordinary elbow abduction ${elbow.abduction} at u=${u}`);
      assert.ok(Math.abs(wrist.twist) < 1e-6, `ordinary wrist twist ${wrist.twist} at u=${u}`);
    }
    let swept: number = 0;
    reader.sweep((_point, padding) => {
      assert.ok(Number.isFinite(padding) && padding >= 0);
      swept++;
    });
    assert.ok(swept > 0);
  });

  test("preserves genuine non-zero source abduction without masking ROM violations", () => {
    const track: SceneTrack.ITrack = buildRightArmTrack([
      { upper: { flexion: 20, abduction: 10, twist: -20 }, lower: { flexion: 40, abduction: 5, twist: 30 }, hand: { flexion: 10, abduction: 0, twist: 0 } },
      { upper: { flexion: 30, abduction: 15, twist: -25 }, lower: { flexion: 60, abduction: 5, twist: 40 }, hand: { flexion: 15, abduction: 0, twist: 0 } },
    ]);
    const reader: SceneTrack.IPrepared = SceneTrack.prepare(track);
    const dt: number = 1 / 12;
    for (const u of [0, 0.5, 1]) {
      const elbow = decomposeForearm(readLocal(reader.sample(u * dt)[0]!, "rightUpperArm", "rightLowerArm"));
      if (u === 0 || u === 1)
        assert.ok(Math.abs(elbow.abduction - 5) < 0.05, `expected exact ~5° source abduction, got ${elbow.abduction}° at u=${u}`);
      else
        assert.ok(elbow.abduction > 4.5 && elbow.abduction < 6, `expected preserved ~5° source abduction, got ${elbow.abduction}° at u=${u}`);
    }
  });
});
