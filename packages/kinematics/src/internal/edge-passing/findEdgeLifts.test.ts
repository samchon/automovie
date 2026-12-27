import type { IAutoMovieFrameReference, IAutoMovieRig, IAutoMovieStagingBody, IAutoMovieStagingKeys, IAutoMovieStagingRelation, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { layBase } from "../root-carrying/layBase";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { findEdgeLifts } from "./findEdgeLifts";

const OPEN = { type: "open" } as const;
const TURNING = { turnX: { type: "bounded", least: -45, most: 45 }, turnY: OPEN, turnZ: OPEN } as const;
const CLEAR: number = 0.05;

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
};

/** Metres from the root to the tip of each limb. The first stands on a base, the root of the second is free. */
const LIMBS: readonly { readonly reach: number; readonly body: IAutoMovieStagingBody }[] = [
  { reach: 2, body: placeBody("limb", createReachRig("limb", ["x", "x"], 1, 0), {}, true) },
  { reach: 0.6, body: placeBody("limb", createReachRig("limb", ["y", "x", "x"], 0.2, 0)) },
];

/** A bed and the gate behind it, whose hinge lies along Z in the plane of both. */
const TRUCK: IAutoMovieRig = {
  type: "rig", id: "truck",
  materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  links: ["frame", "flap"].map((id) => ({ id, mass: null, solids: [] })),
  joints: [{
    id: "hinge", parent: "frame", child: "flap", frame: TRIAL_ORIGIN,
    motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }] },
  }],
  sites: [["bed", "frame"], ["gate", "flap"]].map(([id, link]) => ({
    id: id!, material: "steel", surface: { type: "point" }, on: { type: "link", id: link!, frame: TRIAL_ORIGIN },
  })),
};

const RESTS: readonly {
  readonly title: string;
  readonly hold: NonNullable<IAutoMovieStagingRelation["hold"]>;
  /** Share of the last bar by which the resting point lies behind the tip. */
  readonly behind?: number;
  /** Degrees by which the ground under the rest is turned about the way. */
  readonly tilt?: number;
  readonly lifted: boolean;
}[] = [
  { title: "stays on its place with every turn held", hold: {}, lifted: false },
  { title: "stays on its place and may turn there", hold: TURNING, lifted: false },
  { title: "slides along the same ground and may turn", hold: { ...TURNING, x: OPEN, z: OPEN }, lifted: false },
  { title: "slides along another slope", hold: { ...TURNING, x: OPEN, z: OPEN }, tilt: 30, lifted: true },
  { title: "stays on another point about which it may turn", hold: TURNING, behind: 0.5, lifted: true },
  { title: "may leave the ground", hold: { ...TURNING, y: OPEN }, lifted: true },
];

describe("What is asked to rise behind a contact", (): void => {
  // The ground is named by itself, or as the place that it had at the begin.
  test.each(RESTS.flatMap((rest) => [{ ...rest, kept: false }, { ...rest, kept: true }]))("a tip that $title is lifted: $lifted, its ground from an earlier moment: $kept", ({
    hold, behind = 0, tilt = 0, lifted, kept,
  }): void => {
    for (const { reach, body } of LIMBS) {
      const point = (back: number, turn: number): IAutoMovieFrameReference => {
        const place: IAutoMovieFrameReference = offsetFrom(onBody("ground", "floor"), { x: 0, y: 0, z: reach - back }, turnBy("z", turn));
        return kept ? { type: "held", frame: place, at: atMoment("begin") } : place;
      };
      const back: number = behind * (reach === 2 ? 1 : 0.2);
      const contact: IAutoMovieStagingRelation = {
        type: "relation", id: "step", meet: "frames", during: spanOf(atMoment("begin"), atMoment("lands")),
        a: point(0, 0), b: onBody("limb", "tip"), end: { over: 0, clear: CLEAR },
      };
      const rest: IAutoMovieStagingRelation = {
        type: "relation", id: "rest", meet: "frames", during: spanOf(atMoment("lands"), atMoment("end")),
        a: point(back, tilt), b: offsetFrom(onBody("limb", "tip"), { x: 0, y: 0, z: -back }, turnBy("z", tilt)), hold,
      };
      for (const relations of [[contact, rest], [rest, contact]])
        withTimed({
          ...TRIAL_SETTING, id: "rests", end: atMoment("end"), bodies: [placeGround(), body],
          statements: [momentAt("begin", 0), momentAt("lands", 1), momentAt("end", 2), ...relations],
        }, (timed): void => {
          const { staging, steps, schedule: { seconds } } = timed;
          const number: number = staging.bodies.findIndex(({ id }) => id === "limb");
          const step: number = steps.findIndex(({ stretches }) =>
            stretches.some(({ body: one, from, to }) => one === number && seconds[from]! <= 1 && 1 < seconds[to]!));
          const lifts = valueOf(findEdgeLifts(timed, valueOf(layBase(timed)), step));
          assert.deepEqual(lifts.map(({ edge, moving, height }) => ({ edge, moving, height: Number(height.toFixed(9)) })),
            lifted ? [{ edge: "end", moving: 1, height: CLEAR }] : []);
        });
    }
  });

  test.each([{ turn: 0, lifted: false }, { turn: 30, lifted: true }])("a tip that slides from the bed of a truck along its gate is lifted: $lifted, where the gate turns by $turn degrees meanwhile", ({
    turn, lifted,
  }): void => {
    for (const { reach, body } of LIMBS) {
      const contact: IAutoMovieStagingRelation = {
        type: "relation", id: "step", meet: "frames", during: spanOf(atMoment("begin"), atMoment("lands")),
        a: offsetFrom(onBody("truck", "bed"), { x: 0, y: 0, z: reach }), b: onBody("limb", "tip"), end: { over: 0, clear: CLEAR },
      };
      const rest: IAutoMovieStagingRelation = {
        type: "relation", id: "rest", meet: "frames", during: spanOf(atMoment("lands"), atMoment("end")),
        a: offsetFrom(onBody("truck", "gate"), { x: 0, y: 0, z: reach }), b: onBody("limb", "tip"), hold: { ...TURNING, x: OPEN, z: OPEN },
      };
      const gate = (second: string, value: number): IAutoMovieStagingKeys.IKey =>
        ({ at: atMoment(second), values: [{ of: "hinge", value, rate: 0 }] });
      withTimed({
        ...TRIAL_SETTING, id: "gate", end: atMoment("end"), bodies: [placeBody("truck", TRUCK, {}, true), body],
        statements: [
          momentAt("begin", 0), momentAt("lands", 1), momentAt("end", 2),
          baseOf("opens", "truck", spanOf(atMoment("begin"), atMoment("end")), [gate("begin", 0), gate("lands", 0), gate("end", turn)]),
          contact, rest,
        ],
      }, (timed): void => {
        const { staging, steps, schedule: { seconds } } = timed;
        const number: number = staging.bodies.findIndex(({ id }) => id === "limb");
        const step: number = steps.findIndex(({ stretches }) =>
          stretches.some(({ body: one, from, to }) => one === number && seconds[from]! <= 1 && 1 < seconds[to]!));
        const lifts = valueOf(findEdgeLifts(timed, valueOf(layBase(timed)), step));
        assert.deepEqual(lifts.map(({ edge, moving, height }) => ({ edge, moving, height: Number(height.toFixed(9)) })),
          lifted ? [{ edge: "end", moving: 1, height: CLEAR }] : []);
      });
    }
  });
});
