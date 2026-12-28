import type { IAutoMovieResolvedStaging, IAutoMovieRig, IAutoMovieRigMaterial, IAutoMovieStaging, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { PERSON_LIFTS_STAGING } from "../test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../test/acceptStaged";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { readStaging } from "./readStaging";

test("site defaults follow relation axes and the first stating site through an offset", () => {
  const rail = { x: { type: "bounded", least: 0, most: 0.5 } } as const;
  const runner = { y: { type: "open" } } as const;
  const body = (id: string, holds?: typeof rail | typeof runner) => {
    const block = createBlockRig({
      id, half: { x: 1, y: 1, z: 1 }, mass: 1, sites: [{ id: "end", frame: TRIAL_ORIGIN }],
    });
    return { rig: { ...block, sites: block.sites!.map((site) => ({ ...site, ...(holds && { holds }) })) } };
  };
  for (const reverse of [false, true])
    for (const both of [false, true]) {
      const track = { type: "offset", from: onBody("rail", "end"), by: TRIAL_ORIGIN } as const;
      const slider = onBody("runner", "end");
      const { staging } = stateBodies({
        bodies: [body("rail", rail), body("runner", both ? runner : undefined)],
        statements: [{
          type: "relation", id: "slide", during: spanOf(atMoment("start"), atMoment("last")),
          meet: "frames", a: reverse ? slider : track, b: reverse ? track : slider,
        }],
      });
      const { statement } = staging.statements.at(-1)!;
      assert.ok(statement.type === "relation");
      assert.deepEqual(statement.hold, reverse && both ? runner : rail);
    }
});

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

  test("RD13: fillDefaults skips material scans when friction is stated and uses O(1) lookup otherwise", (): void => {
    let idReads: number = 0;
    const filler: IAutoMovieRigMaterial[] = Array.from({ length: 24 }, (_, i) => ({
      get id(): string {
        ++idReads;
        return `m${i}`;
      },
      friction: 0.2,
    }));
    const wood: IAutoMovieRigMaterial = {
      get id(): string {
        ++idReads;
        return "wood";
      },
      friction: 0.5,
    };
    const buildRig = (): IAutoMovieRig => {
      const crateRig = PERSON_LIFTS_STAGING.bodies.find((b) => b.id === "crate")!.rig as IAutoMovieRig;
      return { ...crateRig, materials: [...filler, wood] };
    };
    const admittedCrate = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: buildRig() }));
    const staging: IAutoMovieStaging = {
      ...PERSON_LIFTS_STAGING,
      bodies: PERSON_LIFTS_STAGING.bodies.map((body) => (body.id === "crate" ? { ...body, rig: admittedCrate.rig } : body)),
      statements: PERSON_LIFTS_STAGING.statements.map((one) => (one.type === "relation" ? { ...one, friction: 0.4 } : one)),
    };
    const rigs = Object.fromEntries(
      staging.bodies.map(({ id, rig }) => [
        id,
        id === "crate" ? admittedCrate : acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: rig as IAutoMovieRig })),
      ]),
    );
    // Reset counter after admission; reading relations with explicit friction must not scan rig.materials
    // beyond baseline rig reading (leaveFollowers + bodyLayout = 50 reads; old code did 100 reads).
    idReads = 0;
    const explicitAnswer = readStaging({ staging, rigs });
    assert.equal(frictionOf(explicitAnswer, "crate-rests"), 0.4);
    const baselineReads: number = idReads;
    assert.ok(baselineReads <= 50, `expected at most 50 baseline material id reads, got ${baselineReads}`);

    // Without explicit friction, lookup uses layout.names.materials (0 extra scans beyond baseline,
    // whereas old code scanned rig.materials per relation for +50 reads).
    const openStaging: IAutoMovieStaging = {
      ...staging,
      statements: PERSON_LIFTS_STAGING.statements,
    };
    idReads = 0;
    const inferredAnswer = readStaging({ staging: openStaging, rigs });
    assert.equal(frictionOf(inferredAnswer, "crate-rests"), 0.7);
    assert.equal(idReads, baselineReads);
  });
});
