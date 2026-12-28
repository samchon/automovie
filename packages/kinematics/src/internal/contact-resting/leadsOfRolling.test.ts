import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieStagingInterval, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createCartRig } from "../test/trial/createCartRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { leadsOfRolling } from "./leadsOfRolling";

const [GROUND, CART] = [0, 1] as const;
/** Number of the first statement that a case adds. */
const NEXT: number = 3;
const OPEN = { type: "open" } as const;
const FREE: IAutoMovieDirections = { turnX: OPEN, turnY: OPEN, turnZ: OPEN };
const whole: IAutoMovieStagingInterval = spanOf(atMoment("begin"), atMoment("end"));
const AHEAD = { position: { x: 0, y: 0.25, z: 4 }, rotation: TRIAL_ORIGIN.rotation };

/** A cart on the ground over 4 seconds. */
const plan = (props: {
  readonly wheels?: Parameters<typeof createCartRig>[1];
  readonly added: readonly IAutoMovieStagingStatement[];
  readonly fixed?: boolean;
  readonly prepared?: () => void;
  readonly opened?: readonly { start: number; end: number }[];
}) => withTimed({
  ...TRIAL_SETTING, id: "rolls", end: atMoment("end"),
  bodies: [
    placeGround(),
    placeBody("cart", createCartRig("cart", props.wheels ?? [{ id: "rear" }]), { place: { position: { x: 0, y: 0.25, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, props.fixed),
    placeBody("board", createCartRig("board", [{ id: "own" }]), { place: { position: { x: 0, y: 0.5, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
  ],
  statements: [momentAt("begin", 0), momentAt("half", 2), momentAt("end", 4), ...props.added],
}, (timed) => leadsOfRolling({
  ...timed,
  ...(props.opened ? { opened: new Map([[NEXT + 2, props.opened]]) } : {}),
  passes: {
    ...timed.passes,
    prepareSurfaces: (staging) => {
      props.prepared?.();
      return timed.passes.prepareSurfaces(staging);
    },
  },
}));

const touch = (id: string, tread: string, during: IAutoMovieStagingInterval = whole, flat: IAutoMovieFrameReference = onBody("ground", "floor")): IAutoMovieStagingStatement => ({
  type: "relation", id, during, a: flat, b: onBody("cart", tread), meet: "surfaces", hold: FREE,
});
const root = (during: IAutoMovieStagingInterval = whole): IAutoMovieStagingStatement =>
  baseOf("travels", "cart", during, [], { root: { in: TRIAL_WORLD, keys: [{ at: atMoment("begin"), place: { ...AHEAD, position: { ...AHEAD.position, z: 0 } } }, { at: atMoment("end"), place: AHEAD }] } });
const turns = (of: string, from: string, to: string): IAutoMovieStagingStatement => ({
  type: "keys", id: `turns-${of}`, body: "cart", pace: { type: "keyed" },
  keys: [{ at: atMoment(from), values: [{ of, axis: "turn", value: 0 }] }, { at: atMoment(to), values: [{ of, axis: "turn", value: 360 }] }],
});

describe("What leads and what follows where something rolls", (): void => {
  test("the wheel of a body whose way is stated follows, and nothing solves its turn", (): void => {
    const { layers, led, written } = plan({ added: [root(), touch("rolls", "rearTread")] });
    assert.deepEqual(layers, [{
      body: CART, taken: [],
      leads: [{ statement: NEXT + 1, interval: { start: 0, end: 4 }, coordinates: Int32Array.of(0), shifts: false, turns: false, pivot: null }],
    }]);
    assert.deepEqual(led, []);
    assert.deepEqual(written, [{ body: CART, coordinate: 0, interval: { start: 0, end: 4 } }]);
  });

  test("a lock takes over only when open and never drives the wheel it reads", (): void => {
    for (const of of ["frontHub", "rearHub"]) {
      const lock: IAutoMovieStagingStatement = {
        type: "lock", id: "brake", during: whole, coordinates: [{ body: "cart", of, axis: "turn" }],
        while: {
          type: "within", within: { most: 1 },
          measure: { type: "coordinate", coordinate: { body: "cart", of: "rearHub", axis: "turn" } },
        },
      };
      for (const opened of [[], [{ start: 1, end: 3 }]]) {
        const { layers, written } = plan({
          wheels: [{ id: "rear" }, { id: "front" }],
          added: [root(), touch("rolls", "rearTread"), lock], opened,
        });
        const held = opened.length > 0 && of === "rearHub";
        assert.deepEqual(layers[0]!.taken, held ? [{ coordinate: 0, second: 1 }] : []);
        assert.deepEqual(written.map(({ interval }) => interval),
          held ? [{ start: 0, end: 1 }, { start: 3, end: 4 }] : [{ start: 0, end: 4 }]);
      }
    }
  });

  test("a later wheel in the same keys takes over at its own first turn", (): void => {
    const key = (at: string, of: string[]) => ({
      at: atMoment(at), values: of.map((name) => ({ of: name, axis: "turn" as const, value: 0 })),
    });
    const { layers, written } = plan({
      wheels: [{ id: "rear" }, { id: "front" }],
      added: [root(), touch("rolls", "rearTread"), {
        type: "keys", id: "wheels", body: "cart", pace: { type: "keyed" },
        keys: [key("begin", ["frontHub"]), key("half", ["rearHub"]), key("end", ["frontHub", "rearHub"])],
      }],
    });
    assert.deepEqual(layers[0]!.taken, [{ coordinate: 0, second: 2 }]);
    assert.deepEqual(written, [{ body: CART, coordinate: 0, interval: { start: 0, end: 2 } }]);
  });

  test("a body follows a wheel whose turn is stated, for as long as it is", (): void => {
    const { layers, led } = plan({ added: [touch("rolls", "rearTread"), turns("rearHub", "half", "end")] });
    assert.deepEqual(led, [{ body: CART, interval: { start: 2, end: 4 } }]);
    const moving = layers.flatMap(({ leads }) => leads).filter(({ shifts }) => shifts);
    assert.deepEqual(moving.map(({ interval, turns: heads, coordinates }) => [interval, heads, coordinates.length]), [[{ start: 2, end: 4 }, true, 0]]);
  });

  test("where the way and the turn are both stated, nothing follows", (): void => {
    const { layers, led, written } = plan({ added: [root(), touch("rolls", "rearTread"), turns("rearHub", "begin", "end")] });
    assert.deepEqual([layers, led, written], [[], [], []]);
  });

  test("a turn runs on behind the last touch until a statement takes it over", (): void => {
    const early: IAutoMovieStagingInterval = spanOf(atMoment("begin"), atMoment("begin", 1));
    const taken = plan({ added: [root(), touch("rolls", "rearTread", early), turns("rearHub", "half", "end")] });
    assert.deepEqual(taken.layers.map((layer) => layer.taken), [[{ coordinate: 0, second: 2 }]]);
    assert.deepEqual(taken.written.map(({ interval }) => interval), [{ start: 0, end: 2 }]);
    const free = plan({ added: [root(), touch("rolls", "rearTread", early)] });
    assert.deepEqual(free.written.map(({ interval }) => interval), [{ start: 0, end: 4 }]);
  });

  test("a rate that takes a turn over goes on from where it is", (): void => {
    const early: IAutoMovieStagingInterval = spanOf(atMoment("begin"), atMoment("begin", 1));
    const spins: IAutoMovieStagingStatement = {
      type: "path", id: "spins", during: spanOf(atMoment("half"), atMoment("end")), pace: { type: "eased" },
      course: { type: "rate", coordinate: { body: "cart", of: "rearHub", axis: "turn" }, rate: 90 },
    };
    const { layers, written } = plan({ added: [root(), touch("rolls", "rearTread", early), spins] });
    assert.deepEqual(layers.map(({ taken }) => taken), [[{ coordinate: 0, second: 2, goesOn: true }]]);
    assert.deepEqual(written.map(({ interval }) => interval), [{ start: 0, end: 2 }]);
  });

  test("on a way without an attitude the wheels turn the body about the point that is led", (): void => {
    const way: IAutoMovieStagingStatement = {
      type: "path", id: "travels", during: whole, pace: { type: "eased" },
      course: {
        type: "points", frame: onBody("cart"), in: TRIAL_WORLD, attitude: { type: "free" },
        points: [{ place: { x: 0, y: 0.25, z: 0 } }, { place: { x: 2, y: 0.25, z: 4 } }],
      },
    };
    const { layers, led } = plan({ wheels: [{ id: "rear", at: { x: 0, y: 0, z: -1 } }], added: [way, touch("rolls", "rearTread")] });
    assert.deepEqual(layers.map(({ leads }) => leads.map(({ shifts, turns: heads, pivot }) => ({ shifts, heads, pivot }))), [[{ shifts: false, heads: true, pivot: TRIAL_ORIGIN.position }]]);
    assert.deepEqual(led, []);
  });

  test("a wheel that steers under its own axis is laid behind those that lead", (): void => {
    const { layers, led } = plan({
      wheels: [{ id: "front", at: { x: 0, y: 0, z: 1 }, steers: true }, { id: "rear", at: { x: 0, y: 0, z: -1 } }],
      added: [touch("fronts", "frontTread"), touch("rears", "rearTread"), turns("rearHub", "begin", "end")],
    });
    assert.deepEqual(layers.map(({ body, leads }) => [body, leads.map(({ statement, shifts, turns: heads, coordinates }) => [statement, shifts, heads, Array.from(coordinates)])]), [
      [CART, [[NEXT + 1, true, true, []]]],
      [CART, [[NEXT, false, false, [0, 1]]]],
    ]);
    assert.deepEqual(led, [{ body: CART, interval: { start: 0, end: 4 } }]);
  });

  test("where a driven wheel stands still, what lies on it follows", (): void => {
    const { layers, led } = plan({ fixed: true, added: [touch("carries", "rearTread", whole, onBody("board", "deck")), turns("rearHub", "begin", "end")] });
    assert.deepEqual(layers.map(({ body, leads }) => [body, leads.map(({ shifts, coordinates }) => [shifts, coordinates.length])]), [[2, [[true, 0]]]]);
    assert.deepEqual(led.map(({ body }) => body), [2]);
  });

  test("without a touch nothing rolls", (): void => {
    let calls = 0;
    const prepared = () => { ++calls; };
    assert.deepEqual(plan({ added: [root()], prepared }), { layers: [], led: [], written: [] });
    assert.equal(calls, 0);
    const rolling = plan({ added: [root(), touch("rolls", "rearTread")], prepared });
    assert.ok(rolling.layers.length > 0);
    assert.equal(calls, 1);
    assert.equal(GROUND, 0);
    assert.deepEqual(rolling.layers.map(({ body }) => body), [CART]);
    assert.deepEqual(rolling.written, [{ body: CART, coordinate: 0, interval: { start: 0, end: 4 } }]);
    assert.ok(rolling.led.every(({ body }) => body !== GROUND));
  });
});
