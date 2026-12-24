import type { IAutoMovieFrameReference, IAutoMovieRig, IAutoMovieStaging, IAutoMovieStagingRelationEdge, IAutoMovieStagingStatement } from "@automovie/interface";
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
/** Number of the first statement that a case adds. */
const NEXT = 4;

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

/** The places at which a staging is refused for something that is not computed. */
const refusals = (staging: IAutoMovieStaging): readonly string[] => {
  const db = createDatabase();
  const run = AutoMovieCompilerStagingCompilation.install({
    records: AutoMovieCompilerRecording.create({ registry: db }),
    rig: () => { throw new Error("Every body states its rig in place."); },
  });
  const compiled = read(db, (context) => run(context, { staging }));
  db.close();
  return compiled.success ? [] : compiled.errors.flatMap(({ kind, segments }) => (kind === "unsupported" ? [segments.join(".")] : []));
};

describe("What no written part of the engine could play", (): void => {
  const alone: IAutoMovieFrameReference = { type: "base", frame: onBody("block") };
  const whole = spanOf(atMoment("begin"));

  test("a staging that states none of it is not refused", (): void => {
    assert.deepEqual(refusals(stage({})), []);
  });

  test("a distance that pairs shall keep asks for a way around", (): void => {
    assert.deepEqual(refusals(stage({ clearance: { margin: 0.01 } })), ["clearance"]);
    const meeting = (law: "clear" | "pass"): IAutoMovieStagingStatement => ({
      type: "meeting", id: "pair", location: TRIAL_LOCATION, during: whole, a: { bodies: ["stand"] }, b: { bodies: ["block"] }, law: { type: law },
    });
    assert.deepEqual(refusals(stage({ more: [meeting("clear")] })), [`statements.${NEXT}`]);
    assert.deepEqual(refusals(stage({ more: [meeting("pass")] })), []);
  });

  test("a way that keeps clear of a surface is refused where there is time for it", (): void => {
    const edges = { begin: { over: 0, clear: 0.05 }, end: { over: 0, clear: 0.05 } };
    assert.deepEqual(refusals(stage({ edges, from: "half" })), [`statements.${NEXT - 1}.begin.clear`]);
    // From the first second to the last one nothing comes to it and nothing leaves.
    assert.deepEqual(refusals(stage({ edges })), []);
  });

  test("a surface that rolls is refused at its relation", (): void => {
    assert.deepEqual(refusals(stage({ rig: ROLLER })), [`statements.${NEXT - 1}`]);
  });

  test("a time that follows from a distance is refused at its moment", (): void => {
    const later: IAutoMovieStagingStatement = {
      type: "instant", id: "later", location: TRIAL_LOCATION, bounds: [{
        after: atMoment("begin"), least: 0,
        prefers: { type: "reach", frame: onBody("block"), to: onBody("stand", "top"), distance: 1, seconds: 1, power: 0.5 },
      }],
    };
    assert.deepEqual(refusals(stage({ more: [later] })), [`statements.${NEXT}`]);
  });

  test("a place that the base alone gives is refused for a movement and not for a judgement", (): void => {
    const goal: IAutoMovieStagingStatement = {
      type: "goal", id: "stays", location: TRIAL_LOCATION, when: { type: "moment", at: atMoment("half") },
      aim: { type: "frame", in: alone, frame: onBody("block") },
    };
    const condition: IAutoMovieStagingStatement = {
      type: "condition", id: "near", location: TRIAL_LOCATION, when: whole,
      that: { type: "within", measure: { type: "distance", from: alone, to: onBody("block") }, within: { most: 1 } },
    };
    assert.deepEqual(refusals(stage({ more: [goal] })), [`statements.${NEXT}`]);
    assert.deepEqual(refusals(stage({ more: [condition] })), []);
  });
});
