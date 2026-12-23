import type {
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStaging,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsSolveOrder } from "./AutoMovieKinematicsSolveOrder";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";

describe("Order of solving", (): void => {
  const relations = (staging: IAutoMovieResolvedStaging): Int32Array =>
    Int32Array.from(staging.statements.flatMap((one, index) => (one.statement.type === "relation" ? [index] : [])));
  const order = (staging: IAutoMovieResolvedStaging, more: Partial<AutoMovieKinematicsSolveOrder.IProps> = {}): IAutoMovieResolvedOrder =>
    acceptStaged(AutoMovieKinematicsSolveOrder.order({
      staging, reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })), active: relations(staging), open: null, rows: new Int32Array(), ...more,
    }));
  /** What each body has without its root, as if a movement of the mass had placed it. */
  const joints = (staging: IAutoMovieResolvedStaging): readonly IAutoMovieResolvedPart.IUnknown[] =>
    staging.bodies.map((body, index) => ({ body: index, root: false, coordinates: Int32Array.from(body.rig.coordinates, (_, number) => number) }));

  test("a body that is held whole follows without a solve, unless it has to share a miss", (): void => {
    const declared: IAutoMovieStaging = {
      ...PERSON_LIFTS_STAGING,
      statements: PERSON_LIFTS_STAGING.statements.map((statement): IAutoMovieStagingStatement =>
        statement.id === "holds" && statement.type === "relation" ? { ...statement, hold: {} } : statement),
    };
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
    const holds: number = staging.statements.findIndex((one) => one.address.path.at(-1) === "holds");
    const active = Int32Array.of(holds);
    assert.deepEqual(order(staging, { active }).carried, [{ body: 2, statement: holds }]);
    const shared = order(staging, { active, rows: active });
    assert.equal(shared.carried.length, 0);
    assert.equal(shared.parts.length, 1);
  });

  test("a part stands behind those that it takes from, and masses that hold each other move together", (): void => {
    const { parts, masses } = order(acceptStaged(readStaged(PERSON_LIFTS_STAGING)));
    parts.forEach((part, index) => part.after.forEach((before) => assert.ok(before < index)));
    assert.ok(masses.some((bodies) => bodies.includes(1) && bodies.includes(2)));
  });

  test("every active statement is in exactly one place, with open and with known roots", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
      for (const open of [null, joints(staging)]) {
        const { parts, carried, given } = order(staging, { open });
        const found: readonly number[] = [...parts.flatMap((part) => [...part.statements]), ...carried.map((one) => one.statement), ...given];
        assert.deepEqual([...found].sort((a, b) => a - b), [...relations(staging)]);
        const unknowns: readonly string[] = parts.flatMap((part) => part.unknowns.flatMap((one) =>
          [...(one.root ? ["root"] : []), ...one.coordinates].map((name) => `${one.body}:${name}`)));
        assert.equal(new Set(unknowns).size, unknowns.length);
      }
    }
  });

  test("a root that is known lets the chains behind it fall apart", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const active = relations(staging).filter((one) => staging.statements[one]?.address.path.at(-1)?.endsWith("-stands"));
    assert.equal(order(staging, { active }).parts.length, 1);
    assert.equal(order(staging, { active, open: joints(staging) }).parts.length, 2);
  });

  test("the order in which statements are listed changes nothing", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    assert.deepEqual(order(staging, { active: relations(staging).reverse() }), order(staging));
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
    const { parts, masses } = order(acceptStaged(readStaged({ ...PERSON_LIFTS_STAGING, bodies, statements: stands })));
    assert.equal(parts.length, 2);
    assert.equal(masses.length, 2);
  });
});
