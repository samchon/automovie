import type { IAutoMovieResolvedStaging, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsSolveOrder } from "./AutoMovieKinematicsSolveOrder";

describe("Order of solving", (): void => {
  const relations = (staging: IAutoMovieResolvedStaging): Int32Array =>
    Int32Array.from(staging.statements.flatMap((one, index) => (one.statement.type === "relation" ? [index] : [])));

  test("a body that is held and one that holds it are solved together or one after the other", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const { parts, masses } = acceptStaged(AutoMovieKinematicsSolveOrder.order({ staging, active: relations(staging), form: "whole" }));
    parts.forEach((part, index) => part.after.forEach((before) => assert.ok(before < index)));
    assert.ok(masses.some((bodies) => bodies.includes(1) && bodies.includes(2)));
  });

  test("every active statement is in exactly one part, in both forms", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
      const active: Int32Array = relations(staging);
      for (const form of ["whole", "carriers"] as const) {
        const { parts } = acceptStaged(AutoMovieKinematicsSolveOrder.order({ staging, active, form }));
        assert.deepEqual(parts.flatMap((part) => [...part.statements]).sort((a, b) => a - b), [...active]);
        const unknowns: readonly string[] = parts.flatMap((part) => part.unknowns.flatMap((one) =>
          [...(one.root ? ["root"] : []), ...one.coordinates].map((name) => `${one.body}:${name}`)));
        assert.equal(new Set(unknowns).size, unknowns.length);
      }
    }
  });

  test("the order in which statements are listed changes nothing", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const active: Int32Array = relations(staging);
    const order = (list: Int32Array): unknown =>
      acceptStaged(AutoMovieKinematicsSolveOrder.order({ staging, active: list, form: "whole" }));
    assert.deepEqual(order(active.slice().reverse()), order(active));
  });

  test("two bodies that share nothing are apart", (): void => {
    const [ground, person] = PERSON_LIFTS_STAGING.bodies;
    assert.ok(ground && person);
    const bodies = [ground, person, { ...person, id: "other", start: { ...person.start, in: { type: "world" as const }, place: { position: { x: 5, y: 1.42, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } }];
    const stands = PERSON_LIFTS_STAGING.statements.flatMap((statement): readonly IAutoMovieStagingStatement[] => {
      if (statement.type === "instant") return [statement];
      if (statement.type !== "relation" || !statement.id.endsWith("stands")) return [];
      const frame: string = `${statement.id.split("-")[0]}-sole`;
      return [statement, { ...statement, id: `other-${statement.id}`, b: { type: "body", body: "other", frame } }];
    });
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({ ...PERSON_LIFTS_STAGING, bodies, statements: stands }));
    const { parts, masses } = acceptStaged(AutoMovieKinematicsSolveOrder.order({ staging, active: relations(staging), form: "whole" }));
    assert.equal(parts.length, 2);
    assert.equal(masses.length, 2);
  });
});
