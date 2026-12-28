import type {
  IAutoMovieDirections,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingRelation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { frameMotion } from "../frame-moving/frameMotion";
import { playSteps } from "../leg-solving/playSteps";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { turnBy } from "../test/trial/turnBy";
import { findOpenRoots } from "./findOpenRoots";

const LOOSE: IAutoMovieDirections = {
  turnX: { type: "bounded", least: -15, most: 15 },
  turnY: { type: "bounded", least: -15, most: 15 },
  turnZ: { type: "open" },
};

/** A beam on a hinge, whose far end is the site `end`. */
function createBeam(size: number): IAutoMovieRig {
  const beam: IAutoMovieRig = createBlockRig({
    id: "beam", half: { x: 0.02 * size, y: 0.02 * size, z: 0.25 * size }, mass: 2,
    sites: [{ id: "end", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 0.5 * size } } }],
  });
  return {
    ...beam, id: "crane",
    links: [{ id: "post", mass: null, solids: [] }, ...beam.links],
    joints: [{
      id: "lift", parent: "post", child: "beamBody",
      frame: { ...TRIAL_ORIGIN, position: { x: 0, y: size, z: 0 } },
      motion: { type: "axes", axes: [{
        id: "turn", motion: "turn", direction: { x: -1, y: 0, z: 0 }, range: { least: -80, most: 80 }, rest: 0,
      }] },
    }],
  };
}

/** Two blocks on a slide. The site `grip` lies on the first one, away from the common mass. */
function createSlider(size: number): IAutoMovieRig {
  const half = { x: 0.03 * size, y: 0.05 * size, z: 0.05 * size };
  const frame: IAutoMovieRig = createBlockRig({
    id: "frame", half, mass: 1,
    sites: [{ id: "grip", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: -0.05 * size, z: 0 } } }],
  });
  return {
    ...frame, id: "slider",
    links: [...frame.links, ...createBlockRig({ id: "part", half, mass: 0.3, sites: [] }).links],
    joints: [{
      id: "rail", parent: "frameBody", child: "partBody",
      frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.1 * size, z: 0 } },
      motion: { type: "axes", axes: [{
        id: "travel", motion: "slide", direction: { x: 0, y: 0, z: 1 },
        range: { least: -0.02 * size, most: 0.02 * size }, rest: 0,
      }] },
    }],
  };
}

/** The beam rises by 40 degrees in a second with the slider at its end. */
function carry(size: number, fixed: boolean, ...relations: readonly Partial<IAutoMovieStagingRelation>[]): IAutoMovieStaging {
  return {
    ...TRIAL_SETTING, id: "carried", end: atMoment("end"),
    bodies: [
      placeBody("crane", createBeam(size), {}, fixed),
      relations.length === 0 ? placeBody("slider", createSlider(size)) : { id: "slider", rig: createSlider(size) },
    ],
    statements: [
      momentAt("begin", 0), momentAt("middle", 0.5), momentAt("end", 1),
      {
        type: "base", id: "rises", body: "crane", during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "keyed" },
        keys: ([["begin", 0], ["end", 40]] as const).map(([moment, value]) => ({
          at: atMoment(moment), values: [{ of: "lift", value, rate: 0 }],
        })),
      },
      ...relations.map((one, index): IAutoMovieStagingRelation => ({
        type: "relation", id: `grips${index}`, meet: "frames", during: spanOf(atMoment("begin")),
        a: onBody("crane", "end"), b: onBody("slider", "grip"), hold: LOOSE, ...one,
      } as IAutoMovieStagingRelation)),
    ],
  };
}

test("a jointed body that one link holds in place is not left to its weight, whatever turns stay free", (): void => {
  const open = (fixed: boolean, ...relations: readonly Partial<IAutoMovieStagingRelation>[]) =>
    findOpenRoots(timeStaging(carry(1, fixed, ...relations)))
      .filter(({ body }) => body === 1)
      .map(({ interval }) => interval);
  for (const fixed of [true, false]) {
    assert.deepEqual(open(fixed, { lead: 1 }), [], "a hold on a link that moves");
    assert.deepEqual(open(fixed, { a: onBody("slider", "grip"), b: onBody("crane", "end"), lead: 0 }), [], "sides in another order");
    assert.deepEqual(open(fixed, { lead: 1, during: spanOf(atMoment("begin"), atMoment("middle")) }), [{ start: 0.5, end: 1 }], "let go half way");
    assert.deepEqual(open(fixed), [{ start: 0, end: 1 }], "nothing holds it");
    assert.deepEqual(open(fixed, { lead: 1, hold: { ...LOOSE, y: { type: "open" } } }), [{ start: 0, end: 1 }], "a height that stays open");
    assert.deepEqual(open(fixed, {}, { hold: { ...LOOSE, x: { type: "held", value: 0.1 } } }), [{ start: 0, end: 1 }], "two places at once");
  }
});

test("a root pin to a free body does not count as known just because a holder carries a jointed link", (): void => {
  const slider: IAutoMovieRig = createSlider(1);
  const block: IAutoMovieRig = createBlockRig({ id: "block", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, sites: [] });
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "mixedHold", end: atMoment("end"),
    bodies: [
      placeBody("crane", createBeam(1), {}, true),
      placeBody("slider", slider),
      placeBody("block", block),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      {
        type: "relation", id: "limb", meet: "frames", during: spanOf(atMoment("begin")), lead: 1,
        a: onBody("crane", "end"), b: onBody("slider", "partBody"), hold: LOOSE,
      },
      {
        type: "relation", id: "freePin", meet: "frames", during: spanOf(atMoment("begin")),
        a: onBody("block"), b: onBody("slider", "grip"), hold: LOOSE,
      },
    ],
  };
  assert.deepEqual(
    findOpenRoots(timeStaging(staging)).filter(({ body }) => body === 1).map(({ interval }) => interval),
    [{ start: 0, end: 1 }],
  );
});

test("a support that stands pins a root whose only free turn is about the line of its weight", (): void => {
  const open = (hold: IAutoMovieDirections, rotation = TRIAL_ORIGIN.rotation, down = "y", swapped: boolean = false) => {
    const post = createBlockRig({
      id: "post", half: { x: 0.1, y: 0.5, z: 0.1 }, mass: null, sites: [{ id: "top", frame: { ...TRIAL_ORIGIN, rotation } }],
    });
    const [a, b] = swapped
      ? [onBody("slider", "grip"), onBody("post", "top")]
      : [onBody("post", "top"), onBody("slider", "grip")];
    return findOpenRoots(timeStaging({
      ...TRIAL_SETTING, id: "pivot", end: atMoment("end"),
      gravity: { x: 0, y: 0, z: 0, [down]: -9.80665 },
      bodies: [placeBody("post", post, {}, true), placeBody("slider", createSlider(1))],
      statements: [momentAt("begin", 0), momentAt("end", 1), {
        type: "relation", id: "pivot", meet: "frames", during: spanOf(atMoment("begin")), a, b, hold,
      }],
    })).filter(({ body }) => body === 1).map(({ interval }) => interval);
  };
  const free = [{ start: 0, end: 1 }];
  const level = TRIAL_ORIGIN.rotation;
  const turnY: IAutoMovieDirections = { turnY: { type: "open" } };
  for (const swapped of [false, true]) {
    assert.deepEqual(open(turnY, level, "y", swapped), [], "an upright pivot");
    assert.deepEqual(open({ turnZ: { type: "open" } }, turnBy("x", 90), "y", swapped), [], "a frame that lies, and its axis stands");
    assert.deepEqual(open({ turnZ: { type: "open" } }, level, "z", swapped), [], "another way down");
    assert.deepEqual(open(turnY, level, "z", swapped), free, "a level pivot under another weight");
    assert.deepEqual(open(turnY, turnBy("x", 1), "y", swapped), free, "a pivot that leans");
    assert.deepEqual(open({ turnX: { type: "open" } }, level, "y", swapped), free, "a hinge under the weight");
    assert.deepEqual(open({ ...turnY, turnX: { type: "open" } }, level, "y", swapped), free, "a second free turn");
    assert.deepEqual(open({ ...turnY, x: { type: "open" } }, level, "y", swapped), free, "a side that stays open");
  }
  assert.deepEqual(open({ turnY: { type: "bounded", least: -15, most: 15 } }), [], "a range about the weight");
  assert.deepEqual(open({ ...turnY, turnX: { type: "held", value: 20 } }), free, "a turn that is held aslant");
});

test("a stationary open-turn support contact or an unstated touch with a standing body keeps the root mass-led", (): void => {
  const openTurns: IAutoMovieDirections = {
    turnX: { type: "open" },
    turnY: { type: "open" },
    turnZ: { type: "open" },
  };
  const railStaging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "stationaryRail", end: atMoment("end"),
    bodies: [
      placeBody("post", createBlockRig({ id: "post", half: { x: 0.1, y: 0.5, z: 0.1 }, mass: null, sites: [] }), {}, true),
      placeBody("slider", createSlider(1)),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      {
        type: "relation", id: "rail", meet: "frames", during: spanOf(atMoment("begin")),
        a: onBody("post"), b: onBody("slider", "grip"), hold: openTurns,
      },
    ],
  };
  assert.deepEqual(
    findOpenRoots(timeStaging(railStaging)).filter(({ body }) => body === 1).map(({ interval }) => interval),
    [{ start: 0, end: 1 }],
  );
  const touchStaging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "standingTouch", end: atMoment("end"),
    bodies: [
      placeBody("floor", createBlockRig({ id: "floor", half: { x: 1, y: 0.1, z: 1 }, mass: null, sites: [] }), {}, true),
      placeBody("other", createSlider(1)),
      placeBody("mover", createSlider(1)),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      {
        type: "relation", id: "stands", meet: "frames", during: spanOf(atMoment("begin")),
        a: onBody("floor"), b: onBody("other", "partBody"), hold: openTurns,
      },
      {
        type: "relation", id: "touches", meet: "frames", during: spanOf(atMoment("begin")),
        a: onBody("other"), b: onBody("mover", "grip"), hold: openTurns,
      },
    ],
  };
  assert.deepEqual(
    findOpenRoots(timeStaging(touchStaging)).filter(({ body }) => body === 2).map(({ interval }) => interval),
    [{ start: 0, end: 1 }],
  );
});

test.each([0.5, 3])("a jointed body stays at the link that holds it while this one moves, size %d", (size): void => {
  const input = timeStaging(carry(size, true, {}));
  const played = playSteps(input, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
  assert.equal(played.type, "played");
  const { timed, movement } = played;
  const { frames } = timed.staging.statements.find(({ statement }) => statement.id === "grips0")!;
  for (let index: number = 0; index <= 20; ++index) {
    const side = index === 20 ? "left" : "right";
    const read = frameMotion(timed, movement.pieces, frames.slice(0, 2), index / 20, side);
    assert.ok(read.success, JSON.stringify(read));
    const [a, b] = read.value.map(({ at }) => at.position);
    for (const axis of ["x", "y", "z"] as const)
      near(b![axis], a![axis], 1e-6 * size, `${axis} at ${index / 20} s`);
  }
});

test("indexes holders once across many sections instead of rescanning per section", (): void => {
  const input = timeStaging(carry(1, true, { lead: 1, during: spanOf(atMoment("begin"), atMoment("middle")) }));
  const sectionCount: number = 40;
  const sections = Array.from({ length: sectionCount }, (_, i) => ({
    body: 1,
    by: "rest" as const,
    holder: -1,
    depth: 0,
    interval: { start: i / sectionCount, end: (i + 1) / sectionCount },
  }));
  let holderReads: number = 0;
  const countedHolders = new Proxy(input.holders, {
    get(target, prop, receiver) {
      if (typeof prop === "string" && /^\d+$/.test(prop)) ++holderReads;
      return Reflect.get(target, prop, receiver);
    },
  });
  const open = findOpenRoots({ ...input, holders: countedHolders }, sections);
  assert.deepEqual(open, [{ body: 1, interval: { start: 0.5, end: 1 } }]);
  // Indexed once in O(|holders|); rescanning holders per section reads O(sections * |holders|).
  assert.equal(holderReads, input.holders.length);
});
