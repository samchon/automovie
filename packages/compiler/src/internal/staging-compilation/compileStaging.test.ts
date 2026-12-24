import type {
  IAutoMovieFrameReference,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingAddition,
  IAutoMovieStagingManner,
  IAutoMovieStagingRelationEdge,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { createDatabase } from "../records/createDatabase";
import { read } from "../test/read";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeStand } from "../test/trial/placeStand";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { turnBy } from "../test/trial/turnBy";

const BLOCK: IAutoMovieRig = createBlockRig({
  id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2,
  sites: [{ id: "under", frame: { position: { x: 0, y: -0.1, z: 0 }, rotation: turnBy("z", 180) }, patch: { x: 0.1, z: 0.1 } }],
});
const ROLLER: IAutoMovieRig = { ...BLOCK, sites: BLOCK.sites!.map((site) => ({ ...site, rolls: { x: 1, y: 0, z: 0 } })) };

/** A block that rests on a stand from 1 s on and lies on it before, with one thing more. */
const stage = (props: {
  readonly rig?: IAutoMovieRig;
  readonly clearance?: IAutoMovieStaging["clearance"];
  readonly edges?: { readonly begin?: IAutoMovieStagingRelationEdge; readonly end?: IAutoMovieStagingRelationEdge };
  readonly from?: "begin" | "half";
  readonly more?: readonly IAutoMovieStagingStatement[];
}): IAutoMovieStaging => ({
  ...TRIAL_SETTING, id: "rests", end: atMoment("end"), clearance: props.clearance ?? null,
  bodies: [
    placeStand("stand", { x: 0, y: 1, z: 0 }, { x: 0.5, z: 0.5 }),
    placeBody("block", props.rig ?? BLOCK, { in: onBody("stand", "top"), place: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
  ],
  statements: [
    momentAt("begin", 0), momentAt("half", 1), momentAt("end", 2),
    meetAt("lies", spanOf(atMoment(props.from ?? "begin")), onBody("stand", "top"), onBody("block", "under"), props.edges ?? {}),
    ...(props.more ?? []),
  ],
});

/** The places of what is drawn without its calculation. The motion is there in every case. */
const uncalculated = (staging: IAutoMovieStaging): readonly string[] => {
  const db = createDatabase();
  const run = AutoMovieCompilerStagingCompilation.install({
    records: AutoMovieCompilerRecording.create({ registry: db }),
    rig: () => { throw new Error("Every body states its rig in place."); },
  });
  const compiled = read(db, (context) => run(context, { staging }));
  db.close();
  assert.ok(compiled.value !== null, compiled.success ? "" : JSON.stringify(compiled.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return compiled.success ? [] : compiled.errors.flatMap(({ kind, segments }) => (kind === "uncalculated" ? [segments.join(".")] : []));
};

describe("What no written part of the engine calculates", (): void => {
  const alone: IAutoMovieFrameReference = { type: "base", frame: onBody("block") };
  const whole = spanOf(atMoment("begin"));

  test("a staging that states none of it tells nothing", (): void => {
    assert.deepEqual(uncalculated(stage({})), []);
  });

  test("a distance that pairs shall keep is calculated and not told", (): void => {
    assert.deepEqual(uncalculated(stage({ clearance: { margin: 0.01 } })), []);
    const meeting = (law: "clear" | "pass" | "solid" | "stick"): IAutoMovieStagingStatement => ({
      type: "meeting", id: "pair", location: TRIAL_LOCATION, during: whole, a: { bodies: ["stand"] }, b: { bodies: ["block"] }, law: { type: law },
    });
    assert.deepEqual(uncalculated(stage({ more: [meeting("clear")] })), []);
    assert.deepEqual(uncalculated(stage({ more: [meeting("pass")] })), []);
    assert.deepEqual(uncalculated(stage({ more: [meeting("solid")] })), []);
    assert.deepEqual(uncalculated(stage({ more: [meeting("stick")] })), []);
  });

  test("a way that keeps clear of a surface is calculated and not told", (): void => {
    const edges = { begin: { over: 0, clear: 0.05 }, end: { over: 0, clear: 0.05 } };
    assert.deepEqual(uncalculated(stage({ edges, from: "half" })), []);
    assert.deepEqual(uncalculated(stage({ edges })), []);
  });

  test("a surface that rolls is calculated and not told", (): void => {
    assert.deepEqual(uncalculated(stage({ rig: ROLLER })), []);
  });

  test("a manner is played whole", (): void => {
    const manner = (shift: IAutoMovieStagingManner["shift"]): IAutoMovieStagingStatement => ({
      type: "manner", id: "tired", location: TRIAL_LOCATION, body: "block", during: whole, seed: 7, ...(shift === undefined ? {} : { shift }),
    });
    assert.deepEqual(uncalculated(stage({ more: [manner(undefined)] })), []);
    assert.deepEqual(uncalculated(stage({ more: [manner({ free: 0 })] })), []);
    assert.deepEqual(uncalculated(stage({ more: [manner({ free: 2 })] })), []);
  });

  test("an addition is played, on a frame too", (): void => {
    const shake = (on: IAutoMovieStagingAddition["on"][number]): IAutoMovieStagingStatement => ({
      type: "addition", id: "shakes", location: TRIAL_LOCATION, during: whole, ramp: 0.1, on: [on],
      law: { type: "wave", period: 1, sines: [{ amplitude: 1, phase: 0 }] },
    });
    const frame = shake({ type: "frame", frame: onBody("block"), in: onBody("stand"), move: { x: 0, y: 0.01, z: 0 } });
    assert.deepEqual(uncalculated(stage({ more: [frame] })), []);
  });

  test("a time that follows from a distance is computed and not told", (): void => {
    const later: IAutoMovieStagingStatement = {
      type: "instant", id: "later", location: TRIAL_LOCATION, bounds: [{
        after: atMoment("begin"), least: 0,
        prefers: { type: "reach", frame: onBody("block"), to: onBody("stand", "top"), distance: 1, seconds: 1, power: 0.5 },
      }],
    };
    assert.deepEqual(uncalculated(stage({ more: [later] })), []);
  });

  test("a place that the base alone gives is read, for a movement and for a judgement", (): void => {
    const goal: IAutoMovieStagingStatement = {
      type: "goal", id: "stays", location: TRIAL_LOCATION, when: { type: "moment", at: atMoment("half") },
      aim: { type: "frame", in: alone, frame: onBody("block") },
    };
    const condition: IAutoMovieStagingStatement = {
      type: "condition", id: "near", location: TRIAL_LOCATION, when: whole,
      that: { type: "within", measure: { type: "distance", from: alone, to: onBody("block") }, within: { most: 1 } },
    };
    assert.deepEqual(uncalculated(stage({ more: [goal] })), []);
    assert.deepEqual(uncalculated(stage({ more: [condition] })), []);
  });

  test("a part that moves by itself and a force from outside are calculated and not told", (): void => {
    const rig: IAutoMovieRig = {
      ...BLOCK,
      loose: [{
        type: "cord", id: "line", material: "surface", closed: false, radius: 0.005, density: 0.2, stretch: null, bend: 0, twist: 0, damping: 0.5,
        rest: Float64Array.of(0.1, 0.1, 0, 0.3, 0.1, 0), fixed: [{ link: "blockBody", points: Uint32Array.of(0) }],
      }],
    };
    const pushes: IAutoMovieStagingStatement = {
      type: "influence", id: "blows", location: TRIAL_LOCATION, when: whole, law: { type: "field", on: { bodies: ["block"] }, in: { type: "world" }, even: { x: 0.1, y: 0, z: 0 } },
    };
    assert.deepEqual(uncalculated(stage({ rig })), []);
    assert.deepEqual(uncalculated(stage({ more: [pushes] })), []);
  });

  test("an event that never comes is calculated and not told", (): void => {
    const event: IAutoMovieStagingStatement = {
      type: "instant", id: "falls", location: TRIAL_LOCATION,
      at: {
        type: "event", after: atMoment("begin"),
        that: { type: "within", measure: { type: "distance", from: onBody("stand", "top"), to: onBody("block", "under") }, within: { least: 1 } },
      },
    };
    const goal: IAutoMovieStagingStatement = {
      type: "goal", id: "behind", location: TRIAL_LOCATION, when: { type: "moment", at: atMoment("falls") },
      aim: { type: "frame", in: onBody("stand", "top"), frame: onBody("block"), hold: { y: { type: "held", value: 5 } } },
    };
    assert.deepEqual(uncalculated(stage({ more: [event, goal] })), []);
  });
});
