import { AutoMovieCoreBoneIndex } from "@automovie/core";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSeated,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanAuthoring } from "../../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanEvaluator } from "../../../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { placeHumanActionResult } from "../../../action-preparation/placeHumanActionResult";
import { humanFixtureBody } from "../../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../../test/motions/motionActionContext";
import { requireMotionValue } from "../../../test/motions/requireMotionValue";
import { balance } from "./balance";
import { plan } from "./plan";
import { template } from "./template";

test("a seated rise publishes its placed clock, seat-off contact, cuts and balance", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const seat: IAutoMovieMotionHumanSeated.ISeat = {
    at: {
      x: 0,
      y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
      z: body.rest[AutoMovieCoreBoneIndex.leftFoot]!.z - 0.1,
    },
    yaw: 0,
    depth: 0.45,
  };
  const measured = requireMotionValue(AutoMovieMotionHumanBase.prepareSeating(entry, { seat }));
  const down: IAutoMovieMotionHumanPhases<"start" | "end" | "lower" | "touch" | "settled"> =
    requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult(entry, {
      phases: [
        { name: "lower", length: measured.times.contact, fixed: true, event: false },
        { name: "touch", length: measured.times.seated - measured.times.contact, fixed: true, event: false },
        { name: "settled", length: measured.end - measured.times.seated, fixed: true, event: false },
      ],
    }));
  const sitting: IAutoMovieMotionHumanPrepared =
    requireMotionValue(AutoMovieMotionHumanAuthoring.prepareResult(entry, {
      phases: down,
      base: requireMotionValue(AutoMovieMotionHumanBase.sitDown(entry, {
        phases: down,
        times: { contact: "touch", seated: "settled" },
        seat,
      })),
      parts: [],
    }));
  assert.equal(sitting.ends?.kind, "seated");
  const evaluate = AutoMovieMotionHumanEvaluator.prepareRead(body, sitting);
  const seated: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
    posture: evaluate(sitting.end - 1e-6, [], undefined, entry.entry.posture),
    base: sitting.ends!,
    supports: sitting.contacts.filter(({ end }): boolean => end === 1),
  });

  const planned = requireMotionValue(plan(seated));
  const placed = requireMotionValue(placeHumanActionResult(plan(seated), seated));
  const risen: IAutoMovieMotionHumanPrepared = requireMotionValue(template(seated));
  assert.ok(nclose(risen.end, placed.end));
  assert.equal(risen.ends?.kind, "standing");
  // A grounded rise names no contact instant, so the decisive contact publishes nothing.
  assert.equal(planned.contact, undefined);
  assert.equal(risen.decisive, undefined);
  assert.deepEqual(risen.yields, planned.yields);
  assert.deepEqual(risen.balance, balance);
  assert.deepEqual(Object.keys(risen.interrupts).sort(), ["sit", "stand", "walk"]);
  // The single fixed phase adds no event of its own; seat-off precedes standing.
  const names: string[] = risen.events.map(({ name }: IAutoMovieMotionEvent): string => name);
  assert.ok(!names.includes("rise"));
  const seatOff: number = names.indexOf("seatOff");
  const standing: number = names.indexOf("standing");
  assert.ok(seatOff >= 0 && standing > seatOff);
});
