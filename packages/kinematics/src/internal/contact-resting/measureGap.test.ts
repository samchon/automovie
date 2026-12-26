import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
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
