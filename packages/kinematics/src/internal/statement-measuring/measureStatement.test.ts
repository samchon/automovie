import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { measureStatement } from "./measureStatement";

describe("measureStatement prepares only the requested poses and relations", (): void => {
  const read = (id: string, second: number, side: "left" | "right") => {
    const start = atMoment("start");
    const during = spanOf(start, atMoment("last"));
    const { staging, seconds, pose, numbers, unknowns } = stateBodies({
      bodies: ["cart", "load"].map((body, index) => ({
        rig: createBlockRig({ id: body, mass: 1, half: { x: 0.1, y: 0.2, z: 0.3 }, sites: [] }),
        place: { ...TRIAL_ORIGIN, position: { x: 2 + 4 * index, y: 0, z: 0 } },
      })),
      statements: [
        { type: "relation", id: "carry", during, a: onBody("cart"), b: onBody("load"), meet: "frames", lead: 1 },
        { type: "relation", id: "pin", during, a: TRIAL_WORLD, b: onBody("cart"), meet: "frames",
          hold: { x: { type: "kept", at: start } } },
        goalOnPlace("centre", atMoment("last"), {
          type: "held", at: start, frame: { type: "mass", bodies: ["cart"] },
        }, TRIAL_ORIGIN.position),
      ],
    });
    const work = { relations: 0, kept: 0, current: 0 };
    const counted = (which: "kept" | "current"): IAutoMovieResolvedPose => ({
      get bodies() {
        ++work[which];
        return pose.bodies;
      },
    });
    const measured = measureStatement({
      staging: {
        ...staging,
        statements: staging.statements.map((one, index) => index !== numbers.get("carry") ? one : {
          ...one,
          get statement(): IAutoMovieResolvedStatement["statement"] {
            ++work.relations;
            return one.statement;
          },
        }),
      },
      statement: numbers.get(id)!, second, side, seconds, unknowns, pose: counted("current"),
      kept: [{ moment: staging.statements[numbers.get("pin")!]!.from, pose: counted("kept") }],
      ways: [], moved: [], solids: null, bases: null,
    });
    const value = acceptStaged(measured);
    assert.deepEqual(measured.warnings ?? [], []);
    return { ...value, work };
  };

  test("a direction kept from this instant needs only the current sweep", (): void => {
    const begin = read("pin", 0, "right");
    const later = read("pin", 1, "left");
    assert.deepEqual(begin.rows.map(({ part }) => part), ["y", "z", "turnX", "turnY", "turnZ"]);
    near(later.rows[0]!.least, 2, 1e-12, "kept x");
    near(later.derivative[0]!, 1, 1e-12, "cart shift");
    assert.equal(later.drift, null);
    assert.ok(later.work.kept > 0 && begin.work.current > 0);
    assert.deepEqual([begin.work.kept, begin.work.relations, later.work.relations], [0, 0, 0]);
  });

  test("a held mass uses the carrying relation on its own side of the seam", (): void => {
    const right = read("centre", 1, "right");
    const left = read("centre", 1, "left");
    near(right.rows[0]!.value, 4, 1e-12, "carried at the beginning");
    near(left.rows[0]!.value, 2, 1e-12, "alone before the beginning");
    assert.deepEqual([right.work.relations, left.work.relations], [2, 2]);
  });

  test("a clock statement asks for no sweep", (): void => {
    const { rows, derivative, drift, work } = read("last", 1, "left");
    assert.deepEqual(rows, []);
    assert.equal(derivative.length, 0);
    assert.equal(drift?.length, 0);
    assert.deepEqual(work, { relations: 0, kept: 0, current: 0 });
  });
});
