import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsBaseChecking as Checking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { viewPieces } from "../motion-measuring/viewPieces";
import { acceptStaged } from "../test/acceptStaged";
import { partedLoad } from "../test/partedLoad";
import { playStated } from "../test/playStated";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import type { IFindings } from "./IFindings";
import { keepAnswers } from "./keepAnswers";
import { readSupports } from "./readSupports";

function checkInput(count: number, statements: readonly IAutoMovieStagingStatement[]): Checking.IProps {
  const rigs: readonly IAutoMovieResolvedBody[] = partedLoad().staging.bodies;
  const crate: IAutoMovieRig = rigs[1]!.rig.rig;
  const { staging, schedule, motion }: playStated.IPlayed = playStated({
    end: 4,
    instants: { land: 1, release: 2 },
    bodies: [
      { id: "floor", rig: rigs[0]!.rig.rig, fixed: true },
      ...Array.from({ length: count }, (_: unknown, i: number): playStated.IBody => ({ id: "load" + i, rig: crate })),
    ],
    statements,
  });
  return {
    staging, schedule, pieces: viewPieces(staging, motion),
    reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
    clearances: [], masses: [], wanted: [], interval: motion.interval, last: null,
  };
}

const seat: IAutoMovieStagingStatement = {
  type: "relation", id: "touch", meet: "surfaces", during: spanOf(atMoment("land"), atMoment("release")),
  a: onBody("floor", "face"), b: onBody("load0", "face"),
};

test("support answers distinguish an unknown force from a known zero in either edit order", (): void => {
  const unknown: Checking.IProps = checkInput(1, [seat, {
    type: "influence", id: "push", when: spanOf(atMoment("land"), atMoment("release")),
    law: { type: "force", at: onBody("load0"), in: TRIAL_WORLD, force: { x: 5, y: 0, z: 0 } },
  }]);
  const zero: Checking.IProps = {
    ...unknown, forces: [{ phase: 1, bodies: Int32Array.of(1), applied: [] }],
  };
  const pending: Checking.IChecked = acceptStaged(Checking.check(unknown));
  const held: Checking.IChecked = acceptStaged(Checking.check(zero));
  assert.deepEqual(pending.answers.supports.map((one: IFindings): number => one.untested.length), [0, 1, 0]);
  assert.deepEqual(held.answers.supports.map((one: IFindings): number => one.holds.length), [0, 1, 0]);
  for (const [input, expected] of [[unknown, pending], [zero, held]] as const)
    for (const [previous, checked] of [[unknown, pending], [zero, held]] as const) {
      const next: Checking.IChecked = acceptStaged(Checking.check({ ...input, last: { ...previous, checked } }));
      assert.deepEqual(next, expected);
      if (input === previous) assert.equal(next.answers.supports[1], checked.answers.supports[1]);
    }
});

test("support answers retain empty slots without reading joint coordinates for unborne bodies", (): void => {
  let visits: number = 0;
  function observe(input: Checking.IProps): readonly IFindings[] {
    visits = 0;
    const bodies: readonly IAutoMovieResolvedBody[] = input.staging.bodies.map(
      (body: IAutoMovieResolvedBody): IAutoMovieResolvedBody => ({
        ...body,
        rig: {
          ...body.rig,
          get coordinates(): IAutoMovieResolvedRig["coordinates"] {
            ++visits;
            return body.rig.coordinates;
          },
        },
      }),
    );
    const props: Checking.IProps = { ...input, staging: { ...input.staging, bodies } };
    return acceptStaged(readSupports(props, keepAnswers(props)));
  }
  const empty: IFindings = { violations: [], holds: [], untested: [] };
  const grounded: Checking.IProps = checkInput(1, [seat]);
  const found: readonly IFindings[] = observe(grounded);
  assert.deepEqual(found.map((one: IFindings): number => one.holds.length), [0, 1, 0]);
  assert.ok(visits > 0);
  for (const count of [8, 16]) {
    assert.deepEqual(observe(checkInput(count, [])), Array<IFindings>(count).fill(empty));
    assert.equal(visits, 0);
  }
  const loose: Checking.ILoose = {
    phase: 1, bodies: new Int32Array(), relations: grounded.schedule.phases[1]!.relations,
  };
  assert.deepEqual(observe({ ...grounded, loose: [loose] }), [empty, empty, empty]);
  assert.equal(visits, 0);
  assert.deepEqual(observe({ ...grounded, loose: [{ ...loose, bodies: Int32Array.of(1) }] }), [empty, empty]);
  assert.equal(visits, 0);
});
