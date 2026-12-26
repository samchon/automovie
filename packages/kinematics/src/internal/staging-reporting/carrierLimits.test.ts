import type { IAutoMovieResolvedRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { openContext } from "../clearance-measuring/openContext";
import { viewPieces } from "../motion-measuring/viewPieces";
import { TWO_LEGGED_RIG } from "../test/TWO_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { carrierLimits } from "./carrierLimits";

test("all limits of a link find once what bears it over a time", (): void => {
  const { staging, schedule, motion } = playStated({ end: 2, statements: [], bodies: [{ id: "one", rig: TWO_LEGGED_RIG, place: [0, 1, [0, 1]] }] });
  const [body] = staging.bodies;
  const { rig } = body!;
  let reads: number = 0;
  const counted: IAutoMovieResolvedRig = Object.defineProperty({ ...rig }, "ends", {
    get: () => {
      ++reads;
      return rig.ends;
    },
  });
  const watched: typeof staging = { ...staging, bodies: [{ ...body!, rig: counted }] };
  const limits = carrierLimits({
    context: openContext({ staging: watched, schedule, pieces: viewPieces(watched, motion) }),
    reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })), masses: [], wanted: [], held: [],
  }, 0, []).filter(({ field }) => field !== "power");
  assert.ok(limits.length > 2, limits.map(({ field }) => field).join());
  reads = 0;
  const [first, ...others] = limits;
  first!.ask({ start: 0, end: 1 });
  const once: number = reads;
  assert.ok(once > 0);
  for (const { ask } of others) ask({ start: 0, end: 1 });
  assert.equal(reads, once);
  // Another time has its own bearers.
  for (const { ask } of limits) ask({ start: 1, end: 2 });
  assert.equal(reads, 2 * once);
});
