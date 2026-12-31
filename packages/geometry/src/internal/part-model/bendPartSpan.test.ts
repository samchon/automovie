import type { IAutoMovieRigCouplingTable } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { primitiveForm } from "../model-form/primitiveForm";
import { identity } from "../rigid-transforms/transform/identity";
import { bendPartSpan } from "./bendPartSpan";

/** Length of the bar, metres. */
const SPAN = 2;
/** The angle that a turn may miss, radians: 0.5 % of the arm that it carries. */
const LIMIT = 0.005;
/** Height of a cubic half at a share of its length from its support, as a share of the travel. */
const height = (t: number): number => (3 * t - t ** 3) / 2;
/** Rise of each segment of a half in shares of the travel, from the middle to the support. */
const RISES = {
  linear: [1],
  cubic: [1, 0.75, 0.5, 0.25].map((t) => height(t) - height(t - 0.25)),
} as const;

/** The bar of a form over a slide along Y that goes as far to both sides. */
function bend(form: keyof typeof RISES, travel: number) {
  return bendPartSpan({
    form, prefix: "bar", shapeType: "box", rootToMount: identity(),
    cell: primitiveForm({ type: "box", width: SPAN, height: 0.02, depth: 0.02 }, identity()),
    slideLinkId: "sag", slideRange: [-travel, travel], slideHome: 0, allocateId: (id) => id,
  }).segments;
}

type Rows = IAutoMovieRigCouplingTable["rows"];

function follow(rows: Rows, leader: number): number {
  const next: number = Math.max(1, rows.findIndex((row) => row.leader >= leader));
  const [a, b] = [rows[next - 1]!, rows[next]!];
  return a.follower + ((b.follower - a.follower) * (leader - a.leader)) / (b.leader - a.leader);
}

describe("bendPartSpan", (): void => {
  for (const form of ["linear", "cubic"] as const) {
    const rises: readonly number[] = RISES[form];
    /** Length of one segment, which the steepest one cannot rise by more than. */
    const segment: number = SPAN / (2 * rises.length);
    const most: number = segment / Math.max(...rises);

    test(`every hinge of a ${form} half follows its exact turn up to the greatest travel`, (): void => {
      const segments = bend(form, most);
      assert.equal(segments.length, 2 * rises.length);
      const tables: readonly Rows[] = segments.map(({ coupling }) => {
        assert.ok(coupling.type === "table");
        return coupling.rows;
      });
      const [left, right] = [tables.slice(0, rises.length), tables.slice(rises.length)];
      assert.deepEqual(left, right);
      /** Slope of one segment, degrees. */
      const slope = (index: number, at: number): number =>
        (Math.asin(Math.max(-1, Math.min(1, (rises[index]! * at) / segment))) * 180) / Math.PI;
      // The turn is steepest at the ends, so those places come ever closer to them.
      const places: readonly number[] = [
        ...Array.from({ length: 2001 }, (_, i) => most * (i / 1000 - 1)),
        ...Array.from({ length: 45 }, (_, i) => most * (1 - 2 ** -i)),
      ];
      for (const at of places) {
        let missed: number = 0;
        for (const [index, rows] of left.entries()) {
          const exact: number = slope(index, at) - (index === 0 ? 0 : slope(index - 1, at));
          missed += Math.abs(follow(rows, at) - exact);
        }
        assert.ok((missed * Math.PI) / 180 <= LIMIT * (1 + 1e-9), `${missed} degrees at ${at}`);
      }

      // Even rows that are as close as the closest pair would be many more.
      for (const rows of left) {
        const closest: number = Math.min(...rows.slice(1).map(({ leader }, i) => leader - rows[i]!.leader));
        if (rows === left.at(-1)) assert.ok((2 * most) / closest > 10 * rows.length, `${rows.length} rows, ${closest} m apart`);
        // Six halvings of each side, and one more interval for each further halving at an end.
        assert.ok(rows.length <= 2 * (2 ** 6 + 53) + 1, `${rows.length} rows`);
      }
    });

    test(`a ${form} span keeps its hinge ranges at the ends of its rows and refuses a longer travel`, (): void => {
      for (const { hingeRange, coupling } of bend(form, most / 2)) {
        assert.ok(coupling.type === "table");
        const ends: readonly number[] = [coupling.rows[0]!.follower, coupling.rows.at(-1)!.follower];
        assert.deepEqual(hingeRange, [Math.min(...ends), Math.max(...ends)]);
        assert.deepEqual([coupling.rows[0]!.leader, coupling.rows.at(-1)!.leader], [-most / 2, most / 2]);
      }
      assert.throws(() => bend(form, most * 1.001), RangeError);
    });
  }
});
