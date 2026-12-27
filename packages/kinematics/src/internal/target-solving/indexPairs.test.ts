import type { IAutoMovieResolvedPart, IAutoMovieResolvedReads, IAutoMovieResolvedStaging, IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { indexPairs } from "./indexPairs";
import { solidsOf } from "./solidsOf";

const DIGITS: number = 10;

/** A bar with one hinge for each of its digits, and a ball. */
const rigs: readonly IAutoMovieRig[] = [DIGITS, 0].map((digits) => ({
  type: "rig", id: `rig${digits}`,
  materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  links: Array.from({ length: digits + 1 }, (_, link) => ({
    id: `link${link}`, mass: null, solids: [{ kind: "sphere", id: `hull${link}`, material: "steel", radius: 0.01, transform: TRIAL_ORIGIN }],
  })),
  joints: Array.from({ length: digits }, (_, digit) => ({
    id: `joint${digit}`, parent: "link0", child: `link${digit + 1}`, frame: TRIAL_ORIGIN,
    motion: { type: "axes", axes: [{ id: "about", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 90 }, rest: 0 }] },
  })),
}));

test("each part reads the pairs of its own links and statements alone, in their order", (): void => {
  const resolved = rigs.map((rig) => AutoMovieKinematicsRigAdmission.admit({ rig }).value!);
  const { bodies, first } = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: resolved }).value!;
  const ball: number = DIGITS + 1;
  let count: number = 0;
  // Each digit has a pair with the ball that a meeting keeps apart. The last statement asks for a pair of the bar itself.
  const pairs = Array.from({ length: DIGITS + 1 }, (_, digit): AutoMovieKinematicsStatementMeasuring.ISolidPair => ({
    get pair() {
      ++count;
      return digit === DIGITS ? { type: "apart", a: 0, b: ball, gap: 0 } as const : { type: "apart", a: ball, b: digit + 1, gap: 0 } as const;
    },
    statement: digit === DIGITS ? 1 : 0, rank: 0,
  }));
  const may: readonly IAutoMovieResolvedPart.IUnknown[] = [{ body: 0, root: false, coordinates: Int32Array.from({ length: DIGITS }, (_, digit) => digit) }];
  const scope = {
    staging: { bodies: resolved.map((rig) => ({ rig })), statements: [{ statement: { type: "meeting" } }, { statement: { type: "goal" } }] } as unknown as Pick<IAutoMovieResolvedStaging, "bodies" | "statements">,
    reads: { statements: [{ may }, { may }] } as unknown as Pick<IAutoMovieResolvedReads, "statements">,
  };
  const index = indexPairs(pairs);
  const ask = (digit: number, statements: readonly number[], indexed: boolean): readonly [number, readonly number[]] => {
    count = 0;
    const own = solidsOf({ bodies, first, slack: 0, pairs }, first, new Set([0]), new Set(), new Set(statements), {
      ...scope, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(digit) }], ...(indexed && { index }),
    });
    return [count, own!.pairs.map((one) => pairs.indexOf(one))];
  };
  for (const digit of [3, 7]) {
    assert.deepEqual(ask(digit, [], true), [1, [digit]], `digit ${digit}`);
    assert.deepEqual(ask(digit, [], false), [DIGITS + 1, [digit]], `digit ${digit} without the lists`);
  }
  assert.deepEqual(ask(5, [1], true), [2, [5, DIGITS]], "with a statement of its own");
});
