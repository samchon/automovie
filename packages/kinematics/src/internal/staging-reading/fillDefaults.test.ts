import type { IAutoMovieResolvedStaging, IAutoMovieRig, IAutoMovieRigMaterial, IAutoMovieStaging, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { PERSON_LIFTS_STAGING } from "../test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../test/acceptStaged";
import { readStaging } from "./readStaging";

/** Read the staging with another material of the crate, which rests on the earth and is held by a palm. */
function readWith(material: IAutoMovieRigMaterial, friction?: number): IAutoMovieStagingResult<IAutoMovieResolvedStaging, IAutoMovieResolvedStaging | null> {
  const staging: IAutoMovieStaging = {
    ...PERSON_LIFTS_STAGING,
    bodies: PERSON_LIFTS_STAGING.bodies.map((body) => (body.id === "crate" ? { ...body, rig: { ...(body.rig as IAutoMovieRig), materials: [material] } } : body)),
    statements: PERSON_LIFTS_STAGING.statements.map((one) => (one.type === "relation" && friction !== undefined ? { ...one, friction } : one)),
  };
  const rigs = staging.bodies.map(({ id, rig }) => [id, acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: rig as IAutoMovieRig }))] as const);
  return readStaging({ staging, rigs: Object.fromEntries(rigs) });
}

/** The friction that a relation got. */
const frictionOf = (answer: ReturnType<typeof readWith>, id: string): number | undefined => {
  const statement = acceptStaged(answer)!.statements.find(({ address }) => address.path[0] === id)!.statement;
  assert.ok(statement.type === "relation");
  return statement.friction;
};
const assumed = ({ warnings = [] }: ReturnType<typeof readWith>): readonly unknown[] =>
  warnings.flatMap(({ kind, segments, value }) => (segments.at(-1) === "friction" ? [[kind, segments, value]] : []));

describe("The friction of a relation", (): void => {
  test("only a coefficient supplied by the material pair also requests sliding friction", () => {
    for (const stated of [undefined, 0, 0.625, 0.625 + Number.EPSILON, 0.3]) {
      const answer = readWith({ id: "wood", pairs: [{ with: "earth", friction: 0.625 }] }, stated);
      const row = acceptStaged(answer)!.statements.find(({ address }) => address.path[0] === "crate-rests")!;
      assert.equal(row.materialFriction, stated === undefined ? true : undefined);
      assert.equal(frictionOf(answer, "crate-rests"), stated ?? 0.625);
    }
  });

  test("the mean of both materials needs no word", (): void => {
    const answer = readWith({ id: "wood", friction: 0.5 });
    assert.equal(frictionOf(answer, "crate-rests"), 0.7);
    assert.deepEqual(assumed(answer), []);
  });

  test("a number of one side alone is assumed for the pair and told", (): void => {
    const answer = readWith({ id: "wood" });
    assert.equal(frictionOf(answer, "crate-rests"), 0.9);
    assert.equal(frictionOf(answer, "holds"), 0.8);
    assert.deepEqual(assumed(answer), [
      ["missing", ["statements", 6, "friction"], 0.9],
      ["missing", ["statements", 7, "friction"], 0.8],
    ]);
  });

  test("a measured row or a number of the relation leaves nothing to assume", (): void => {
    const measured = readWith({ id: "wood", pairs: [{ with: "earth", friction: 0.6 }] });
    assert.equal(frictionOf(measured, "crate-rests"), 0.6);
    assert.deepEqual(assumed(measured), [["missing", ["statements", 7, "friction"], 0.8]]);
    assert.deepEqual(assumed(readWith({ id: "wood" }, 0.3)), []);
  });
});
