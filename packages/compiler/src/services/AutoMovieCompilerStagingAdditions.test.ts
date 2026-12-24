import type {
  IAutoMovieStaging,
  IAutoMovieStagingAddition,
  IAutoMovieStagingAdditionLaw,
  IAutoMovieStagingBody,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { addOver } from "../internal/test/trial/addOver";
import { atMoment } from "../internal/test/trial/atMoment";
import { createReachRig } from "../internal/test/trial/createReachRig";
import { createRowRig } from "../internal/test/trial/createRowRig";
import { createTrialReader } from "../internal/test/trial/createTrialReader";
import { distance } from "../internal/test/trial/distance";
import { goalOnPlace } from "../internal/test/trial/goalOnPlace";
import { goalOnValue } from "../internal/test/trial/goalOnValue";
import type { ITrialReader } from "../internal/test/trial/ITrialReader";
import { momentAt } from "../internal/test/trial/momentAt";
import { near } from "../internal/test/trial/near";
import { onBody } from "../internal/test/trial/onBody";
import { PAST_RANGE } from "../internal/test/trial/PAST_RANGE";
import { placeBody } from "../internal/test/trial/placeBody";
import { placeStand } from "../internal/test/trial/placeStand";
import { spanOf } from "../internal/test/trial/spanOf";
import { TRIAL_LOCATION } from "../internal/test/trial/TRIAL_LOCATION";
import { TRIAL_SETTING } from "../internal/test/trial/TRIAL_SETTING";
import { within } from "../internal/test/trial/within";

/*
 * Movements on top of other ones, through the whole compilation. Every expected number follows
 * from the declared laws and wishes by hand.
 */

const { distance: NEAR, angle: TURN, time: MOMENT } = TRIAL_SETTING.tolerance;
const whole = spanOf(atMoment("begin"), atMoment("end"));

/** Bodies over some seconds, with the moment `half` in the middle. */
const stage = (end: number, bodies: readonly IAutoMovieStagingBody[], statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging => ({
  ...TRIAL_SETTING, id: "added", end: atMoment("end"), bodies,
  statements: [momentAt("begin", 0), momentAt("half", end / 2), momentAt("end", end), ...statements],
});

const wave = (amplitude: number, period: number, phase: number = 0): IAutoMovieStagingAdditionLaw =>
  ({ type: "wave", period, sines: [{ amplitude, phase }] });
const waveAt = (second: number, amplitude: number, period: number, phase: number = 0): number =>
  amplitude * Math.sin(2 * Math.PI * (second / period + phase));

/** Two readers show a body in one movement, as closely as a joint has to keep its range. */
const movesAlike = (one: ITrialReader, other: ITrialReader, body: string, hinges: readonly string[]): void => {
  near(one.end, other.end, MOMENT, "the end");
  for (const second of [0, ...within(0, one.end, 40), one.end]) for (const hinge of hinges)
    near(one.value(body, `${hinge}.turn`, second), other.value(body, `${hinge}.turn`, second), PAST_RANGE.deg, `${hinge} of the ${body} at ${second}`);
};

describe("A wave over an arm that reaches", (): void => {
  const PLACE = { x: 0, y: -0.4, z: 0.4 } as const;
  const [AMPLITUDE, PERIOD, END]: readonly [number, number, number] = [15, 0.7, 2];
  const reach = (added: readonly IAutoMovieStagingStatement[]): ITrialReader => createTrialReader(stage(
    END, [placeBody("arm", createReachRig("arm", ["x", "x", "x"], 0.3, 20), {}, true)],
    [goalOnPlace("reaches", atMoment("end"), onBody("arm", "tip"), PLACE), ...added],
  ));

  test("the sum of way and wave meets the place at every phase of the wave", (): void => {
    const ways: readonly number[] = [0, 0.2, 0.4, 0.6, 0.8].map((phase) => {
      const reader = reach([addOver("sways", "arm", "h1", whole, wave(AMPLITUDE, PERIOD, phase))]);
      assert.deepEqual(reader.findings, [], `phase ${phase}`);
      assert.ok(distance(reader.frame("arm", "tip", END, "left").position, PLACE) <= NEAR, `the tip at phase ${phase}`);
      return reader.value("arm", "h1.turn", END) - waveAt(END, AMPLITUDE, PERIOD, phase);
    });
    // The way makes room for what the wave has at that second, so it is another one each time.
    assert.ok(Math.max(...ways) - Math.min(...ways) > TURN, `ways ${ways.join()}`);
  });

  test("a wave of size 0 changes nothing", (): void => {
    const silent: IAutoMovieStagingAddition = { ...addOver("sways", "arm", "h1", whole, wave(AMPLITUDE, PERIOD)), size: 0 };
    movesAlike(reach([silent]), reach([]), "arm", ["h0", "h1", "h2"]);
  });

  test("what cannot be laid is told at its statement, and the others lie as without it", (): void => {
    const others = [
      addOver("sways", "arm", "h1", whole, wave(AMPLITUDE, PERIOD)),
      addOver("shivers", "arm", "h2", whole, wave(2, 0.3)),
    ];
    const stops: IAutoMovieStagingAdditionLaw = {
      type: "wave", sines: [{ amplitude: 5, phase: 0 }], period: { keys: [{ at: atMoment("begin"), value: 1 }, { at: atMoment("end"), value: 0 }] },
    };
    const reader = reach([...others, addOver("stops", "arm", "h0", whole, stops)]);
    // Three moments, the wish and the two other waves stand before it.
    const told: readonly string[] = [...reader.findings, ...reader.warnings].filter((finding) => finding.includes('"statements",6'));
    assert.equal(told.length, 1, [...reader.findings, ...reader.warnings].join("\n"));
    movesAlike(reader, reach(others), "arm", ["h0", "h1", "h2"]);
  });
});

describe("A wave over hinges in a row", (): void => {
  test("it counts once, also between and at two targets", (): void => {
    const reader = createTrialReader(stage(2, [placeBody("row", createRowRig("row", ["low", "high"]), {}, true)], [
      goalOnValue({ id: "first", at: atMoment("half"), body: "row", of: "low", axis: "turn", value: 40, spread: 0.1 }),
      goalOnValue({ id: "second", at: atMoment("end"), body: "row", of: "low", axis: "turn", value: 10, spread: 0.1 }),
      // At 1 s it is at its top, and at 2 s at its bottom.
      addOver("sways", "row", "low", whole, wave(20, 0.8)),
      addOver("nods", "row", "high", whole, wave(20, 0.8)),
    ]));
    near(reader.value("row", "low.turn", 1), 40, 0.1 + TURN, "the first target");
    near(reader.value("row", "low.turn", 2), 10, 0.1 + TURN, "the second target");
    // Nothing leads the high hinge, so it shows the wave alone.
    for (const second of within(0, 2, 40)) near(reader.value("row", "high.turn", second), waveAt(second, 20, 0.8), TURN, `the wave at ${second}`);
  });

  test("a wave that is quicker than its hinge may be asks for no time and is named", (): void => {
    const open = (added: readonly IAutoMovieStagingStatement[]): ITrialReader => createTrialReader({
      ...TRIAL_SETTING, id: "opens", end: atMoment("open"),
      bodies: [placeBody("row", createRowRig("row", ["low", "high"], { speed: 30, acceleration: 60 }), {}, true)],
      statements: [
        momentAt("begin", 0),
        { type: "instant", id: "open", location: TRIAL_LOCATION, bounds: [{ after: atMoment("begin"), least: 0 }] },
        {
          type: "keys", id: "opens", location: TRIAL_LOCATION, body: "row", pace: { type: "fastest" },
          keys: [
            { at: atMoment("begin"), values: [{ of: "low", axis: "turn", value: 0, rate: 0 }] },
            { at: atMoment("open"), values: [{ of: "low", axis: "turn", value: 90, rate: 0 }] },
          ],
        },
        ...added,
      ],
    });
    const reader = open([addOver("shakes", "row", "high", spanOf(atMoment("begin"), atMoment("open")), wave(10, 0.5))]);
    // Half a second up to 30 degrees per second, 75 degrees at that speed, half a second down.
    near(reader.end, 3.5, 0.002, "the time that the way alone needs");
    near(open([]).end, reader.end, MOMENT, "the time without the wave");
    assert.ok([...reader.findings, ...reader.warnings].some((finding) => finding.includes('"statements",3')), "the wave is named");
    // It is played all the same, and once, over the seconds that were found.
    for (const second of within(0, reader.end, 40)) near(reader.value("row", "high.turn", second), waveAt(second, 10, 0.5), TURN, `the wave at ${second}`);
  });
});

describe("Noise and draws over an arm whose end is held", (): void => {
  const HINGES: readonly string[] = Array.from({ length: 7 }, (_, index) => `h${index}`);
  const TOP = { x: 0.3, y: 0.5, z: 0.6 } as const;
  const END: number = 2;
  const hold = (added: readonly IAutoMovieStagingStatement[]): ITrialReader => createTrialReader(stage(
    END,
    [placeStand("stand", TOP, { x: 0.05, z: 0.05 }), placeBody("arm", createReachRig("arm", ["y", "x", "y", "x", "y", "x", "y"], 0.2, 10), {}, true)],
    [{
      type: "relation", id: "holds", location: TRIAL_LOCATION, during: whole, meet: "frames", a: onBody("stand", "top"), b: onBody("arm", "tip"),
      hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
    }, ...added],
  ));
  const isHeld = (reader: ITrialReader, label: string): void => {
    for (const second of [0, ...within(0, END, 50), END])
      assert.ok(distance(reader.frame("arm", "tip", second).position, TOP) <= NEAR, `${label}: the end at ${second}`);
  };
  /** Degrees by which some hinge at some second is elsewhere in two readers. */
  const apart = (one: ITrialReader, other: ITrialReader): number => Math.max(...within(0, END, 20).flatMap((second) =>
    HINGES.map((hinge) => Math.abs(one.value("arm", `${hinge}.turn`, second) - other.value("arm", `${hinge}.turn`, second)))));
  const manner = (seed: number, free: number): IAutoMovieStagingStatement =>
    ({ type: "manner", id: "loose", location: TRIAL_LOCATION, body: "arm", during: whole, shift: { free }, seed });
  const quiet: { reader: ITrialReader | null } = { reader: null };
  const still = (): ITrialReader => (quiet.reader ??= hold([]));

  test("the end stays, and what nothing asks for moves with the noise", (): void => {
    const reader = hold(HINGES.map((hinge, seed) => addOver(`noise${seed}`, "arm", hinge, whole, {
      type: "keys", curve: { keys: [
        { at: atMoment("begin"), value: 0 }, { at: atMoment("half"), value: seed % 2 === 0 ? 8 : -8 }, { at: atMoment("end"), value: 0 },
      ] },
    })));
    isHeld(reader, "keys");
    assert.ok(apart(reader, still()) > TURN, "the free turns follow");
    const noisy = hold(HINGES.map((hinge, seed) => ({
      ...addOver(`noise${seed}`, "arm", hinge, whole, { type: "noise", seed, frequency: 1, parts: 2 }), size: 8,
    })));
    isHeld(noisy, "noise");
    assert.ok(apart(noisy, still()) > TURN, "the free turns follow the noise");
  });

  test("every seed holds the end with another pose", (): void => {
    const readers: readonly ITrialReader[] = Array.from({ length: 20 }, (_, seed) => hold([manner(seed, 5)]));
    readers.forEach((reader, seed) => {
      isHeld(reader, `seed ${seed}`);
      for (const other of readers.slice(seed + 1)) assert.ok(apart(reader, other) > 1e-3, `seed ${seed} is another one`);
    });
    assert.ok(readers.some((reader) => apart(reader, still()) > TURN), "a draw is seen");
  });

  test("a spread of 0 changes nothing", (): void => {
    movesAlike(hold([manner(3, 0)]), still(), "arm", HINGES);
  });
});

describe("Hinges that trail another one", (): void => {
  const DELAY: number = 0.4;
  const trail = (id: string, body: string, hinge: string, of: { readonly body: string; readonly of: string }): IAutoMovieStagingAddition =>
    addOver(id, body, hinge, whole, { type: "lag", of: { ...of, axis: "turn" }, delay: DELAY });
  const lead = (body: string, hinge: string, value: number): IAutoMovieStagingStatement =>
    goalOnValue({ id: `${body}-${hinge}`, at: atMoment("end"), body, of: hinge, axis: "turn", value, spread: 0.1 });

  test("a row of them has its pose at the target and is behind before", (): void => {
    const follow = (added: readonly IAutoMovieStagingStatement[]): ITrialReader => createTrialReader(stage(
      1, [placeBody("row", createRowRig("row", ["one", "two", "three"]), {}, true)],
      [lead("row", "one", 40), lead("row", "two", 20), lead("row", "three", 10), ...added],
    ));
    // The last one is stated first, so its leader still changes when it is first laid.
    const reader = follow([trail("last", "row", "three", { body: "row", of: "two" }), trail("next", "row", "two", { body: "row", of: "one" })]);
    const even = follow([]);
    for (const [hinge, value] of [["one", 40], ["two", 20], ["three", 10]] as const)
      near(reader.value("row", `${hinge}.turn`, 1), value, 0.1 + TURN, `${hinge} at the target`);
    // Half way the first one has gone 20 degrees, and 0.4 s before it has hardly begun.
    assert.ok(even.value("row", "two.turn", 0.5) - reader.value("row", "two.turn", 0.5) > 5, "the second is behind");
  });

  test("one of another body waits for it and leaves it as it is, with the names in both orders", (): void => {
    for (const [mast, flag] of [["a", "b"], ["b", "a"]] as const) {
      const bodies = [mast, flag].map((id) => placeBody(id, createRowRig(id, ["low"]), {}, true));
      const reader = createTrialReader(stage(1, bodies, [lead(mast, "low", 40), trail("trails", flag, "low", { body: mast, of: "low" })]));
      movesAlike(reader, createTrialReader(stage(1, bodies, [lead(mast, "low", 40)])), mast, ["low"]);
      // Nothing leads the flag, so it shows by how much the mast has turned since.
      for (const second of within(DELAY, 1, 10))
        near(
          reader.value(flag, "low.turn", second),
          reader.value(mast, "low.turn", second - DELAY) - reader.value(mast, "low.turn", second), 2 * TURN, `the flag at ${second}`,
        );
    }
  });
});
