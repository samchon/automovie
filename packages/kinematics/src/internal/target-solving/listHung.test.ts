import type { IAutoMovieResolvedPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { listHung } from "./listHung";

test("finds the latest solved pose per hanging body without rescanning older knots", (): void => {
  const names = ["bearer", "h1", "h2", "h3", "h4"] as const;
  const timed = timeStaging({
    ...TRIAL_SETTING,
    id: "hung-many",
    end: atMoment("end"),
    bodies: [
      placeBody("bearer", createReachRig("bearer", ["y"], 0.5, 0), {}, true),
      ...names.slice(1).map((id) =>
        placeBody(id, createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }))),
    ],
    statements: [
      momentAt("begin", 0),
      momentAt("end", 10),
      ...names.slice(1).map((id) => ({
        ...meetAt(`hang-${id}`, spanOf(atMoment("begin"), atMoment("end")), onBody("bearer", "tip"), onBody(id)),
        lead: 1 as const,
        hold: { turnX: { type: "open" as const } },
      })),
    ],
  });

  const makeBody = (body: number, x: number): IAutoMovieResolvedPose.IBody => ({
    body,
    root: { ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } },
    velocity: null,
    values: new Float64Array(0),
    rates: null,
  });
  const near: IAutoMovieResolvedPose = { bodies: names.map((_, i) => makeBody(i, -1)) };

  let bodiesReads: number = 0;
  const solved: { readonly second: number; readonly pose: IAutoMovieResolvedPose }[] = [];
  for (let k: number = 0; k < 200; ++k) {
    const rawBodies = names.map((_, i) => makeBody(i, k + i * 0.01));
    const pose: IAutoMovieResolvedPose = {
      get bodies() {
        ++bodiesReads;
        return rawBodies;
      },
    };
    solved.push({ second: k * 0.04, pose });
  }

  const hung = listHung(timed, 8.5, near, solved);
  assert.equal(hung.length, 4);
  for (let i: number = 0; i < 4; ++i) {
    assert.equal(hung[i]!.body, i + 1);
    assert.equal(hung[i]!.on.body, 0);
    assert.equal(hung[i]!.from, solved[199]!.pose);
  }
  // Positive control: old nested reduce read pose.bodies 2 * 4 * 200 = 1600 times.
  // Pre-sorted descending scan with cached body sets reads pose.bodies once for the newest knot!
  assert.ok(bodiesReads <= 8, `expected <= 8 pose.bodies reads, got ${bodiesReads}`);
});
