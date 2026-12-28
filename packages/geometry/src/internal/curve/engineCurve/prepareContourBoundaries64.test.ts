import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { prepareContourBoundaries64 } from "./prepareContourBoundaries64";
import type {
  IAutoMoviePrepareContourBoundaries64,
} from "../../../geometry/curve/IAutoMoviePrepareContourBoundaries64";
import type {
  IAutoMoviePrepareContourBoundaries64Group,
} from "../../../geometry/curve/IAutoMoviePrepareContourBoundaries64Group";
import type {
  IAutoMoviePrepareContourBoundaries64Ring,
} from "../../../geometry/curve/IAutoMoviePrepareContourBoundaries64Ring";

type Ring = IAutoMoviePrepareContourBoundaries64Ring;
type Group = IAutoMoviePrepareContourBoundaries64Group;

// A unit square in the y = 0 plane, offset along x.
const square = (id: string, x: number, unsupported?: string): Ring => ({
  id,
  points: [
    [x, 0, 0],
    [x + 1, 0, 0],
    [x + 1, 0, 1],
    [x, 0, 1],
  ],
  winding: 1,
  ...(unsupported === undefined ? {} : { unsupported }),
});
const run = (
  groups: Group[],
  rings: Ring[][],
  prepareSlit: (rings: Ring[], selection: number[]) => void = (): void => {},
): IAutoMoviePrepareContourBoundaries64.IResult<Group> =>
  prepareContourBoundaries64<Ring, Group>([{ k: 1, groups }], rings, [0, 5], (): undefined => undefined, (): void => {}, prepareSlit, 0.25);

describe("prepareContourBoundaries64", () => {
  test("marks a group unsupported by its first unsupported ring and leaves it unrefined", () => {
    const group: Group = { a: [0], b: [0] };
    const slits: number[][] = [];
    const out = run([group], [[square("a", 0, "open source")], [square("b", 0)]], (_: Ring[], s: number[]): void => {
      slits.push(s);
    });
    assert.equal(group.unsupported, "open source");
    assert.equal(out.interactions.size, 0);
    assert.deepEqual(out.observations, []);
    assert.deepEqual(slits, []);
  });

  test("keeps a group's own unsupported reason", () => {
    const group: Group = { a: [0], b: [0], unsupported: "declared" };
    run([group], [[square("a", 0, "open source")], [square("b", 0)]]);
    assert.equal(group.unsupported, "declared");
  });

  test("qualifies single-ring groups without observations or slits", () => {
    const group: Group = { a: [0], b: [0] };
    const slits: number[][] = [];
    const out = run([group], [[square("a", 0)], [square("b", 0)]], (_: Ring[], s: number[]): void => {
      slits.push(s);
    });
    assert.deepEqual(out.interactions.get(group), { qualified: true, diagnostics: [] });
    assert.deepEqual(out.observations, []);
    assert.deepEqual(slits, []);
  });

  test("observes a merging side and prepares its slit on the side's own rings", () => {
    const group: Group = { a: [0, 1], b: [0] };
    const before: Ring[] = [square("a0", 0), square("a1", 5)];
    const seen: [Ring[], number[]][] = [];
    const out = run([group], [before, [square("b", 0)]], (rings: Ring[], s: number[]): void => {
      seen.push([rings, s]);
    });
    assert.deepEqual(out.interactions.get(group), { qualified: true, diagnostics: [] });
    assert.equal(out.observations.length, 1);
    const [observation] = out.observations;
    assert.deepEqual(
      [observation!.beforeMm, observation!.afterMm, observation!.group, observation!.pass, observation!.side, observation!.refinements],
      [0, 5, 0, 1, "before", 0],
    );
    assert.equal(seen.length, 1);
    assert.equal(seen[0]![0], before);
    assert.deepEqual(seen[0]![1], [0, 1]);
  });

  test("refines again after a slit inserts knots", () => {
    const group: Group = { a: [0], b: [0, 1] };
    const after: Ring[] = [square("b0", 0), square("b1", 5)];
    const out = run([group], [[square("a", 0)], after], (rings: Ring[]): void => {
      const p: AutoMovieVector3Tuple = [0.5, 0, 0];
      rings[0]!.points.splice(1, 0, p);
    });
    assert.deepEqual(out.observations.map((o) => [o.side, o.pass]), [["after", 1], ["after", 2]]);
  });

  test("records a slit failure as the group's unsupported reason", () => {
    const group: Group = { a: [0, 1], b: [0] };
    run([group], [[square("a0", 0), square("a1", 5)], [square("b", 0)]], (): void => {
      throw new Error("boom");
    });
    assert.equal(group.unsupported, "Contour slit preparation unresolved: boom");
  });

  test("keeps an interaction arithmetic failure local to its group", () => {
    const group: Group = { a: [0, 1], b: [0] };
    const collapsed: Ring = { id: "c", points: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], winding: 1 };
    const out = run([group], [[collapsed, square("a1", 5)], [square("b", 0)]]);
    const entry = out.interactions.get(group)!;
    assert.equal(entry.qualified, false);
    assert.equal(entry.diagnostics.length, 1);
    assert.match(entry.diagnostics[0]!, /^Source interaction arithmetic unresolved: .*; geometry retained; work observation incomplete$/);
  });

  test("skips untouched slabs on follow-up refinement passes (NM10)", () => {
    const g0: Group = { a: [0], b: [0, 1] };
    const g1: Group = { a: [0, 1], b: [0] };
    const after0: Ring[] = [square("b0", 0), square("b1", 5)];
    const before1: Ring[] = [square("c0", 10), square("c1", 20)];
    const out = prepareContourBoundaries64<Ring, Group>(
      [
        { k: 1, groups: [g0] },
        { k: 3, groups: [g1] },
      ],
      [[square("a0", 0)], after0, before1, [square("d0", 10)]],
      [0, 5, 10, 15],
      (): undefined => undefined,
      (): void => {},
      (rings: Ring[]): void => {
        // Only slab 0's rings receive a slit knot.
        if (rings === after0) {
          const p: AutoMovieVector3Tuple = [0.5, 0, 0];
          rings[0]!.points.splice(1, 0, p);
        }
      },
      0.25,
    );
    const slab0Passes = out.observations
      .filter((o) => o.beforeMm === 0)
      .map((o) => o.pass);
    const slab1Passes = out.observations
      .filter((o) => o.beforeMm === 10)
      .map((o) => o.pass);
    assert.deepEqual(slab0Passes, [1, 2]);
    // Untouched slab 1 must not be re-checked in pass 2.
    assert.deepEqual(slab1Passes, [1]);
  });
});
