import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieMotionHumanCraft as Craft, AutoMovieMotionHumanPlay as Play } from "@automovie/motions";

import { MotionInventory } from "../../motions/package/MotionInventory";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { SavedMotionNames } from "./SavedMotionNames";

const attitude = { forward: { x: 0, y: -1, z: 0 }, up: { x: 0, y: 0, z: 1 } } as const;
const on = { type: "site", entity: "work", site: "face" } as const;
const pace = { dip: 0.7, approach: 0.6, clear: 0.2, withdraw: 0.5 } as const;

/** Resolve a saved action, and ask the inventory to bind what it became. */
function play(name: string, params: object, rest: Partial<IPlaygroundComposition.IAction> = {}): IPlaygroundComposition.IAction {
  assert.ok(!MotionInventory.templates.has(name), name);
  const present = SavedMotionNames.action({ name, params: params as Record<string, unknown>, ...rest });
  const bound = MotionInventory.templates.get(present.name)?.bind(present.params);
  assert.ok(bound?.success, `${name}: ${JSON.stringify(bound?.success === false ? bound.errors : present.name)}`);
  return present;
}

/** Seconds a pass spends between its first place and its last. */
function spent(path: Craft.IPass["path"]): number {
  return path.type === "strokes"
    ? path.count * (path.seconds.out + path.seconds.back)
    : path.ways.reduce((sum, { seconds }) => sum + seconds, 0);
}

describe("SavedWorkMotions", () => {
  test("a saved painting keeps its dips, taps, brace, seconds and the look from further back", () => {
    const { name, params } = play("paintAtEasel", {
      easel: "easel", brush: "brush", hand: "left", attitude, clear: 0.06, pace,
      palette: {
        prop: "palette", before: "first",
        at: { out: 0.6, up: -0.9, ahead: 1, y: { x: 0, y: 1, z: 0 }, z: { x: 0, y: 0, z: 1 } },
        dip: { x: 0.01, z: 0.03, radius: 0.012, turns: 1.5, seconds: 0.9, attitude },
      },
      strokes: [
        { style: { type: "dab", taps: 3, lift: 0.02 }, from: { x: -0.06, up: 0 }, to: { x: 0.06, up: 0.03 }, seconds: 1.2 },
        { style: { type: "detail", brace: { x: -0.07, up: -0.08 } }, from: { x: 0, up: 0 }, to: { x: 0.01, up: 0 }, seconds: 1 },
      ],
      appraise: { first: "right", back: 0.25, lift: 0.04, tilt: 8, pace: { step: 0.45, look: 1.2 } },
    });
    const work = params as unknown as Craft.IWorkSurface;
    assert.equal(name, "workSurface");
    assert.deepEqual(work.passes.map((pass) => [pass.name, pass.approach]), [["dip1", 0.7], ["stroke1", 0.6], ["stroke2", 0.6]]);
    for (const [i, seconds] of [0.9, 1.2, 1].entries()) assert.ok(Math.abs(spent(work.passes[i]!.path) - seconds) < 1e-9);
    const [dip, dabs, detail] = work.passes;
    assert.ok(dip!.path.type === "through" && dabs!.path.type === "through");
    // One turn and a half ends across from where it began, a radius to either side of the middle.
    assert.deepEqual([dip!.path.from, dip!.path.ways.at(-1)!.to], [{ x: 0.01, z: 0.03 + 0.012 }, { x: 0.01, z: 0.03 - 0.012 }]);
    assert.equal(dabs!.path.ways.filter(({ to }) => to.y === 0).length, 3);
    assert.deepEqual(dabs!.path.ways.at(-1)!.to, { x: 0.06, y: 0.02, z: 0.03 });
    assert.deepEqual(detail!.brace, { digit: "littleTip", at: { x: -0.07, z: -0.08 } });
    assert.deepEqual(work.looks!.map(({ from, until }) => [from, until]), [["start", "dip1Left"], ["dip1Left", "returned"]]);
    assert.deepEqual(work.steps!.falls.map(({ foot, ahead }) => [foot, ahead]), [
      ["right", -0.25], ["left", -0.25], ["left", 0], ["right", 0],
    ]);
  });

  test("a saved wheel turns as far as it did, and its passes keep their instants", () => {
    const hand = { surface: "palm", x: 0.06, z: 0, up: 0, out: { x: 1, y: 0, z: 0 }, fingers: { x: 0, y: 0, z: 1 } } as const;
    const hands = { left: { from: hand }, right: { from: hand } };
    const { name, params } = play("sculptClay", {
      mode: "wheelThrow", wheel: "wheel", rim: on, brace: true,
      passes: [{ stage: "center", seconds: 1.6, turns: 6, hands }, { stage: "pullWall", seconds: 2.4, turns: 5, raise: 0.07, hands }],
      between: { approach: { seconds: 1, turns: 2 }, change: { seconds: 0.8, turns: 3 }, withdraw: { seconds: 0.7, turns: 1 } },
    });
    const work = params as unknown as Craft.IThrowClay;
    assert.equal(name, "throwClay");
    assert.deepEqual(work.passes.map((pass) => [pass.name, pass.approach, pass.seconds]), [["center1", 1, 1.6], ["pullWall2", 0.8, 2.4]]);
    const [head, raise] = work.drives;
    assert.deepEqual(head!.keys.at(-1), { time: "end", travel: 17 * 360 });
    assert.deepEqual(raise!.keys.map(({ time, travel }) => [time, travel]), [
      ["center1", 0], ["center1Done", 0], ["pullWall2", 0], ["pullWall2Done", 0.07],
    ]);
  });

  test("saved marks turn the stand between them and follow the curve of the clay", () => {
    const mark = { on, from: { x: -0.02, z: 0 }, to: { x: 0.02, z: 0 }, bulge: 0.01, attitude, seconds: 0.9 };
    const { params } = play("sculptClay", {
      mode: "tabletopSculpt", stand: "stand", hand: "right", with: { type: "digit", surface: "thumbPad" }, clear: 0.04,
      marks: [{ ...mark, turn: 35 }, mark], body: { lean: 10, gaze: { target: on, recruit: "head" } }, pace,
    });
    const work = params as unknown as Craft.IWorkSurface;
    assert.deepEqual(work.by, { type: "hand", surface: "thumbPad" });
    assert.ok(work.other?.type === "turned");
    assert.deepEqual(work.other.keys.map(({ time, travel }) => [time, travel]), [["mark1", 0], ["mark1Clear", 0], ["mark2", 35]]);
    const { path } = work.passes[0]!;
    assert.ok(path.type === "through");
    assert.deepEqual(path.ways.map(({ to }) => to.y ?? 0), [0.01, 0]);
    assert.deepEqual(work.body, { lean: 10 });
    assert.deepEqual(work.looks, [{ target: on, from: "start", until: "mark2Clear" }]);
  });

  test("a saved saw sinks straight down by its whole depth, and a cue on its last instant finds it", () => {
    const { params, until } = play("woodworkSawSandMeasure", {
      mode: "saw", saw: "saw", hand: "right", cut: on, angle: 30, stroke: { back: -0.13, out: 0.13 }, depth: 0.012, strokes: 6,
      steady: on, pace: { approach: 1, saw: 5.4, withdraw: 0.9 },
    }, { until: { type: "event", event: "sawed" } });
    const { path } = (params as unknown as Craft.IWorkSurface).passes[0]!;
    assert.ok(path.type === "strokes");
    assert.ok(Math.abs(spent(path) - 5.4) < 1e-9);
    // Along the blade and square to it, six steps make one way of 12 mm at 30 degrees to it.
    assert.ok(Math.abs(6 * path.step!.z! - 0.006) < 1e-12);
    assert.ok(Math.abs(6 * path.step!.y! + 0.012 * Math.cos(Math.PI / 6)) < 1e-12);
    assert.deepEqual(until, { type: "event", event: "sawingLeft" });
  });

  test("a saved sanding keeps the hand that steadies and the one that sweeps", () => {
    const sanding = {
      mode: "sand", block: "block", hand: "right", on, from: { x: 0, z: 0 }, to: { x: 0, z: 0.2 }, strokes: 10,
      pace: { approach: 0.8, sand: 4, turn: 0.7, sweep: 0.8, withdraw: 0.6 },
    };
    const bare = play("woodworkSawSandMeasure", sanding).params as unknown as Craft.IWorkSurface;
    assert.deepEqual([bare.withdraw, bare.other, bare.moments], [0.6, undefined, undefined]);
    const swept = play("woodworkSawSandMeasure", { ...sanding, steady: on, sweep: { from: on, to: on } }).params as unknown as Craft.IWorkSurface;
    assert.equal(swept.withdraw, 0.7);
    assert.ok(swept.other?.type === "laid");
    assert.deepEqual(swept.other.places.map(({ from }) => from), ["sanding", "sweeping", "swept"]);
    assert.deepEqual(swept.moments, [{ name: "sweeping", seconds: 0.8 }, { name: "swept", seconds: 0.6 }]);
  });

  test("each mode of a saved game or deck is the action of that mode", () => {
    const place = { out: 0.4, up: 0, ahead: 0.8, y: { x: 0, y: 1, z: 0 }, z: { x: 0, y: 0, z: 1 } };
    const hand = { out: 0.4, up: 0, ahead: 0.8, fingers: { x: 0, y: 0, z: 1 }, palm: { x: 0, y: -1, z: 0 } };
    // Both hands held a squared deck at one saved distance from its middle, each on its own way.
    const holds = { left: { site: "leftHalf", along: 0.02 }, right: { site: "rightHalf", along: -0.02 } };
    for (const [saved, params, present] of [
      ["woodworkSawSandMeasure", {
        mode: "measure", tape: "tape", hand: "right", length: 0.4, end: on, hook: { at: on, surface: "indexPad" },
        pace: { approach: 1, draw: 1, lock: 0.2, read: 1, recoil: 1, withdraw: 1 },
      }, "measureByTape"],
      ["boardGameMove", {
        type: "piece", hand: "left", piece: "pawn", from: on, to: on, lift: 0.08, seconds: { lift: 0.3, carry: 0.4, withdraw: 0.4 },
      }, "movePiece"],
      ["boardGameMove", {
        type: "dice", hand: "left", dice: [{ prop: "die", velocity: { x: 0, y: 0, z: 1 } }],
        shake: { at: hand, to: hand, count: 3, cycle: 0.3 }, throw: { at: hand, follow: 0.3 },
        seconds: { raise: 0.6, sweep: 0.3, follow: 0.3, withdraw: 0.6 },
      }, "rollDice"],
      ["shuffleAndFanCards", {
        type: "overhand", deck: "deck", hand: "left", at: place, packets: [0.05], seconds: { reach: 1, packet: 0.2, settle: 0.3, withdraw: 1 },
      }, "overhandShuffle"],
      ["shuffleAndFanCards", {
        type: "squareDeck", deck: "deck", apart: 0.02, rest: on, above: on, edge: on, taps: 2,
        seconds: { reach: 1, turn: 0.5, tap: 0.2, withdraw: 1 },
      }, "squareDeck"],
      ["shuffleAndFanCards", {
        type: "fan", cards: "cards", holds: "left", at: place, spread: 25,
        seconds: { raise: 1, reach: 0.5, spread: 0.5, leave: 0.4, think: 1, lower: 0.6 },
      }, "fanCards"],
    ] as const) {
      const resolved = play(saved, params);
      const { type: _type, mode: _mode, apart, ...rest } = params as Record<string, unknown>;
      assert.equal(resolved.name, present);
      assert.deepEqual(resolved.params, apart === undefined ? rest : { ...rest, holds }, present);
    }
  });

  test("each piece of saved film gear is the action of that piece, and the eyes stay on the slate's stick", () => {
    const route = { target: on, arrivalFacing: "entry", facing: "entry" };
    const aim = { name: "first", pole: on, toward: on, way: 1 };
    for (const [params, present, added] of [
      [{
        type: "clapperboard", slate: "slate", hand: "left", shown: on, open: 45,
        seconds: { raise: 0.8, lift: 0.35, ready: 0.8, snap: 0.12, pause: 0.3, lower: 0.5 },
      }, "clapSlate", { body: { gaze: { target: { type: "site", entity: "slate", site: "stickGrip" }, recruit: "head" } } }],
      [{ type: "boomMic", boom: "boom", hand: "right", on: { type: "walk", route }, aims: [aim] }, "boomTalk", {}],
      [{
        type: "tripodCamera", rig: "rig", hand: "left", brow: on, seconds: { withdraw: 0.8 },
        moves: [{ name: "found", pan: 15, tilt: 5, focus: 40, seconds: 1.4, hold: 0.8 }],
      }, "operateCamera", {}],
    ] as const) {
      const resolved = play("operateFilmGear", params);
      const { type: _type, ...rest } = params;
      assert.equal(resolved.name, present);
      assert.deepEqual(resolved.params, { ...rest, ...added });
    }
  });

  test("a saved riffle cuts with the right hand and holds up the inner corners it bent the thumbs for", () => {
    const { params } = play("shuffleAndFanCards", {
      type: "riffle", deck: "deck", cut: 0.07, times: 2, thumb: { bent: [20, 45, 50], run: [10, 15, 10] },
      seconds: { reach: 0.8, cut: 0.5, riffle: 0.7, push: 0.5, withdraw: 0.7 },
    });
    const work = params as unknown as Play.IRiffle;
    assert.equal(work.draws, "right");
    assert.ok(!("thumb" in work));
    const { upper, lower } = work.corners;
    assert.ok(upper.up.type === "proportional" && upper.down.type === "proportional" && lower.up.type === "proportional");
    assert.deepEqual([upper.up.y, upper.down.y], [{ metres: 0.01 }, { metres: 0 }]);
    assert.equal(Math.sign(upper.up.x!.metres!), -Math.sign(lower.up.x!.metres!));
  });
});
