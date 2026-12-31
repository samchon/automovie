import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { withTimed } from "../test/trial/withTimed";
import { measureGap } from "./measureGap";

test("one reading of the named bodies tells what lacks in metres and in degrees", (): void => {
  const staging = createDrive([
    momentAt("met", 3),
    {
      type: "goal", id: "nears", when: { type: "moment", at: atMoment("met") }, roots: ["box"],
      aim: { type: "measure", measure: { type: "distance", from: onBody("cart"), to: onBody("box") }, within: { most: 0.5 } },
    },
  ]);
  withTimed(staging, (timed) => {
    const read: number[] = timed.staging.bodies.map(() => 0);
    // Each reading of a body looks at the joints of its entry.
    const pieces = acceptStaged(layBase(timed)).pieces.map((piece): IAutoMovieResolvedPieces => ({
      ...piece, get still() { ++read[piece.body]!; return piece.still; },
    }));
    const gapAt = measureGap(timed, pieces, timed.staging.statements.length - 1);
    // The cart is 2 m ahead after half of its way, and the box stands 1 m beside it.
    const metres = gapAt(2, "m");
    assert.ok(metres.success);
    near(metres.value!.left, Math.sqrt(5) - 0.5, 1e-6, "metres to half a metre");
    const once: readonly number[] = read.slice();
    const [cart, crate, box] = ["cart", "crate", "box"].map((name) => once[timed.staging.bodies.findIndex(({ id }) => id === name)]!);
    assert.ok(cart! > 0 && box! > 0);
    assert.equal(crate, 0, "nobody asks for the crate on the cart");
    assert.deepEqual(gapAt(2, "deg"), { success: true, value: null });
    assert.deepEqual(read, once);
  });
});

test("a held terminal jump inside the owner interval cannot answer earlier distances", () => {
  withTimed(createDrive([
    momentAt("met", 3),
    {
      type: "goal", id: "nears", when: { type: "moment", at: atMoment("met") }, roots: ["box"],
      aim: { type: "measure", measure: { type: "distance", from: TRIAL_WORLD, to: onBody("box") }, within: { most: 0.5 } },
    },
  ]), (timed) => {
    const pieces = acceptStaged(layBase(timed)).pieces.map((piece): IAutoMovieResolvedPieces =>
      timed.staging.bodies[piece.body]!.id !== "box" ? piece : {
        ...piece, place: {
          kind: "place", width: 3, times: Float64Array.of(0, 1),
          coefficients: new Float64Array(12), terminal: Float64Array.of(8, 0, 0),
        },
      });
    const number = timed.staging.statements.length - 1;
    const gap = measureGap(timed, pieces, number, { start: 0, end: 2 });
    const direct = measureGap(timed, pieces, number);
    for (const second of [0.5, 1, 1.5, 2])
      assert.deepEqual(gap(second, "m"), direct(second, "m"));
    assert.notDeepEqual(gap(0.5, "m"), gap(2, "m"));
  });
});

test("where nothing of a contact moves, one reading behind its begin answers for all later seconds", (): void => {
  for (const [body, readings] of [["box", 2], ["cart", 4]] as const) {
    const staging = createDrive([
      momentAt("met", 3),
      {
        type: "goal", id: "nears", when: { type: "moment", at: atMoment("met") }, roots: [body],
        aim: { type: "measure", measure: { type: "distance", from: TRIAL_WORLD, to: onBody(body) }, within: { most: 0.5 } },
      },
    ]);
    withTimed(staging, (timed) => {
      let read: number = 0;
      const pieces = acceptStaged(layBase(timed)).pieces.map((piece): IAutoMovieResolvedPieces => ({
        ...piece, get still() { ++read; return piece.still; },
      }));
      const gapAt = measureGap(timed, pieces, timed.staging.statements.length - 1, { start: 0, end: 4 });
      const found: number[] = [];
      let once: number = 0;
      for (const second of [0, 1, 2, 3]) {
        found.push(acceptStaged(gapAt(second, "m"))!.left);
        once ||= read;
      }
      assert.equal(read, readings * once, body);
      // The box stays 1 m beside the origin. The cart leaves it.
      if (body === "box") found.forEach((left, second) => near(left, 0.5, 1e-9, `the box at ${second} s`));
      else assert.ok(found[1]! < found[2]! && found[2]! < found[3]!, `${found}`);
    });
  }
});
