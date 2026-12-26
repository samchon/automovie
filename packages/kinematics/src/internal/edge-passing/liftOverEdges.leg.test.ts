import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingKeys, IAutoMovieStagingRelation, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { frameMotion } from "../frame-moving/frameMotion";
import { foldAll } from "../leg-solving/foldAll";
import { layBase } from "../root-carrying/layBase";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { liftOverEdges } from "./liftOverEdges";

const OPEN = { type: "open" } as const;

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
};

/** Each leg hangs from a hip that stands still and swings from a contact behind it to one before it in 0.4 s. */
const LEGS = [
  { title: "of a person", hip: 0.52, bar: 0.3, half: 0.192, clear: 0.03, rise: 0 },
  { title: "of a digger", hip: 2.6, bar: 1.5, half: 0.96, clear: 0.15, rise: 0 },
  { title: "of a person on a stair", hip: 0.52, bar: 0.3, half: 0.12, clear: 0.03, rise: 0.08 },
] as const;

/** Degrees of both hinges with which the tip is so far before the hip and so far below it. */
const reach = (bar: number, before: number, below: number): readonly [hip: number, knee: number] => {
  const bent: number = AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.acos(Math.sqrt(before * before + below * below) / (2 * bar)));
  return [bent - AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(before, below)), -2 * bent];
};

describe("The way of a leg on hinges between two contacts", (): void => {
  test.each(LEGS)("a leg $title keeps its height between both of its lifts", ({ hip, bar, half, clear, rise }): void => {
    const [leaves, lands] = [1, 1.4];
    const key = (at: string, before: number, below: number): IAutoMovieStagingKeys.IKey => ({
      at: atMoment(at), values: reach(bar, before, below).map((value, index) => ({ of: `h${index}`, axis: "turn", value, rate: 0 })),
    });
    const contact = (id: string, from: string, to: string, z: number, y: number): IAutoMovieStagingRelation => ({
      type: "relation", id, meet: "frames", during: spanOf(atMoment(from), atMoment(to)),
      a: offsetFrom(onBody("ground", "floor"), { x: 0, y, z }), b: onBody("leg", "tip"),
      hold: { turnX: OPEN, turnY: OPEN, turnZ: OPEN }, begin: { over: 0, clear }, end: { over: 0, clear },
    });
    withTimed({
      ...TRIAL_SETTING, tolerance: { ...TRIAL_SETTING.tolerance, distance: clear / 30 }, id: "swing", end: atMoment("end"),
      bodies: [placeGround(), placeBody("leg", createReachRig("leg", ["x", "x"], bar, 0), {
        place: { position: { x: 0, y: hip, z: 0 }, rotation: turnBy("x", 90) },
      }, true)],
      statements: [
        momentAt("begin", 0), momentAt("leaves", leaves), momentAt("lands", lands), momentAt("end", 2),
        baseOf("goes", "leg", spanOf(atMoment("begin"), atMoment("end")), [
          key("begin", -half, hip), key("leaves", -half, hip), key("lands", half, hip - rise), key("end", half, hip - rise),
        ]),
        contact("first", "begin", "leaves", -half, 0), contact("second", "lands", "end", half, rise),
      ],
    }, (timed): void => {
      const { staging: { bodies, statements, staging: { tolerance } }, steps } = timed;
      const base = valueOf(layBase(timed));
      const body: number = bodies.findIndex(({ id }) => id === "leg");
      const step: number = steps.findIndex(({ stretches }) => stretches.some((one) => one.body === body));
      const lifted = valueOf(foldAll(timed, base.pieces, valueOf(liftOverEdges(timed, base, step))));
      const tip = statements.find(({ statement }) => statement.type === "relation")!.frames[1]!;
      const heightAt = (second: number): number => valueOf(frameMotion(timed, lifted, [tip], second, "left"))[0]!.at.position.y;
      near(heightAt(leaves), 0, tolerance.distance, "the first contact");
      near(heightAt(lands), rise, tolerance.distance, "the second contact");
      for (let look: number = 0; look <= 40; ++look) {
        const second: number = leaves + (lands - leaves) * (0.25 + look / 80);
        const least: number = clear - tolerance.distance;
        assert.ok(heightAt(second) >= least, `${heightAt(second)} m instead of ${least} at ${second} s`);
      }
      for (let look: number = 0; look <= 40; ++look) {
        const second: number = leaves + ((lands - leaves) * look) / 40;
        assert.ok(heightAt(second) >= -tolerance.distance, `${heightAt(second)} m at ${second} s`);
      }
    });
  });
});
