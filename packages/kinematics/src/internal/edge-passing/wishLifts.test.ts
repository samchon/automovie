import type { IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { frameMotion } from "../frame-moving/frameMotion";
import { foldAll } from "../leg-solving/foldAll";
import { layBase } from "../root-carrying/layBase";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { liftStage } from "../test/trial/liftStage";
import { meetAt } from "../test/trial/meetAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { findEdgeLifts } from "./findEdgeLifts";
import { liftOverEdges } from "./liftOverEdges";
import { wishLifts } from "./wishLifts";

const OPEN = { type: "open" } as const;
const TOLERANCE: number = TRIAL_SETTING.tolerance.distance;

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
};

for (const scale of [1, 2])
  for (const equal of [false, true])
    test(`two normals on one link keep the same preferences in either order, equal ${equal}, scale ${scale}`, (): void => {
      const plain = liftStage({ way: 0, clear: 0, lands: false });
      const height: number = scale * 0.1;
      const lower: number = equal ? height : height / 4;
      const read = (reverse: boolean) => {
        const contact = (id: string, angle: number, clear: number) =>
          meetAt(id, spanOf(atMoment("lands"), atMoment("end")), {
            type: "offset", from: onBody("ground", "floor"),
            by: { position: TRIAL_ORIGIN.position, rotation: turnBy("x", angle) },
          }, onBody("gantry", "face"), {
            hold: { turnX: OPEN, turnY: OPEN, turnZ: OPEN },
            begin: { over: 0, clear },
          });
        const first = contact(reverse ? "contactB" : "flat", 0, lower);
        const second = contact(reverse ? "contactA" : "tilted", 60, height);
        return withTimed({
          ...plain, statements: [...plain.statements, ...(reverse ? [second, first] : [first, second])],
        }, (timed) => {
          const base = valueOf(layBase(timed));
          const { staging } = timed;
          const body: number = staging.bodies.findIndex(({ id }) => id === "gantry");
          const step: number = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === body));
          const lifts = valueOf(findEdgeLifts(timed, base, step));
          assert.equal(lifts.length, 2);
          const when: number = lifts[0]!.second;
          assert.equal(lifts[1]!.second, when);
          const wishes = valueOf(wishLifts(timed, base, lifts, when));
          const preferred = wishes.timed.staging.statements
            .slice(staging.statements.length)
            .flatMap(({ frames }, index) => {
              if (wishes.statements.includes(staging.statements.length + index)) return [];
              const aim = frames[0]!;
              assert.equal(aim.type, "fixed");
              return [aim.transform.position];
            })
            .sort((a, b) => a.z - b.z);
          const correction = valueOf(liftOverEdges(timed, base, step));
          const pieces = valueOf(foldAll(timed.passes, base.pieces, correction, staging.staging.tolerance));
          const [face] = valueOf(frameMotion(timed, pieces, [lifts[0]!.frames[1]!], when, "left"));
          return { preferred, place: face!.at.position };
        });
      };
      const first = read(false);
      const second = read(true);
      const detail: string = JSON.stringify({ first, second });
      for (const { place: { y, z } } of [first, second]) {
        assert.ok(y >= lower - TOLERANCE, detail);
        assert.ok((y + Math.sqrt(3) * z) / 2 >= height - TOLERANCE, detail);
      }
      near(first.place.y, second.place.y, TOLERANCE, detail);
      near(first.place.z, second.place.z, TOLERANCE, detail);
      assert.deepEqual(first.preferred, second.preferred, detail);
    });
