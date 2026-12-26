import assert from "node:assert/strict";
import { test } from "vitest";

import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvatures } from "../engineConicPreparation/curvatures";
import { create } from "../engineViewConic/create";
import { point } from "../engineViewConic/point";
import { length } from "./length";
import { prepare } from "./prepare";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";
import type { IAutoMovieQuarters } from "../../../geometry/construction/IAutoMovieQuarters";

const E: number = Math.SQRT2 - 1;
const box: IAutoMovieViewSection.IBox = { extents: [3, 2, 3, 2] };
const shoulders: IAutoMovieQuarters<number> = [E, E, E, E];

// The ellipse perimeter by the Gauss-Kummer series pi (a + b) sum binom(1/2, n)^2 h^n.
function perimeter(a: number, b: number): number {
  const h: number = ((a - b) / (a + b)) ** 2;
  let coefficient: number = 1;
  let sum: number = 1;
  for (let n: number = 1; n < 60; n++) {
    coefficient *= (0.5 - (n - 1)) / n;
    sum += coefficient * coefficient * h ** n;
  }
  return Math.PI * (a + b) * sum;
}

test("measures the circle and the ellipse", (): void => {
  assert.ok(Math.abs(length(prepare({ extents: [1, 1, 1, 1] }, shoulders))! - 2 * Math.PI) < 1e-7);
  assert.ok(Math.abs(length(prepare(box, shoulders))! - perimeter(3, 2)) < 1e-7);
  assert.ok(Math.abs(length(prepare(box, shoulders), [1, 3])! - perimeter(3, 6)) < 1e-7);
  // An axis scale is a metric, so its sign does not change a length.
  assert.ok(Math.abs(length(prepare(box, shoulders), [-2, 1])! - perimeter(6, 2)) < 1e-7);
});

test("reads each circle partition once and respects independent quarter edits", (): void => {
  const { conics } = prepare({ extents: [2, 2, 2, 2] }, shoulders);
  let reads: number = 0;
  const quarters: IAutoMovieViewConic.IQuarter[] = conics.quarters.map((arc: IAutoMovieViewConic.IQuarter): IAutoMovieViewConic.IQuarter => ({
    ...arc,
    get parameters(): readonly number[] {
      ++reads;
      return arc.parameters;
    },
  }));
  const section: Pick<IAutoMovieViewSection.ISection, "conics"> = { conics: { ...conics, quarters } };
  assert.ok(Math.abs(length(section)! - 4 * Math.PI) < 1e-7);
  assert.equal(reads, 4);
  assert.notEqual(conics.quarters[0]!.parameters, conics.quarters[3]!.parameters);
  const last: number[] = [...conics.quarters[3]!.parameters];
  last[2] = last[1]!;
  conics.quarters[3]!.parameters = last;
  assert.equal(length(section), null);
  assert.ok(conics.quarters[0]!.parameters[2]! > last[2]!);
  const fresh = prepare({ extents: [2, 2, 2, 2] }, shoulders);
  assert.ok(Math.abs(length(fresh)! - 4 * Math.PI) < 1e-7);
});

test("measures conic and G2 pieces together like a dense polyline", (): void => {
  const extents: number[] = [3, 2, 4, 1];
  const local: number[] = [0.2, 0.4, 0.6, 0.3];
  const conics = create(extents, local, curvatures(NUMBER, extents, local));
  function polyline(n: number): number {
    let total: number = 0;
    let previous: [number, number] | null = null;
    for (let i: number = 0; i <= n; i++) {
      const phi: number = (2 * Math.PI * i) / n;
      const at = point(conics, phi)!;
      const turn: number = (at.quarter * Math.PI) / 2;
      const next: [number, number] = [
        at.point[0] * Math.cos(turn) - at.point[1] * Math.sin(turn),
        at.point[0] * Math.sin(turn) + at.point[1] * Math.cos(turn),
      ];
      if (previous !== null) total += Math.hypot(next[0] - previous[0], next[1] - previous[1]);
      previous = next;
    }
    return total;
  }
  // The polyline falls short by a term in 1 / n², which one of twice as many chords removes.
  const total: number = (4 * polyline(8000) - polyline(4000)) / 3;
  assert.ok(Math.abs(length({ conics })! - total) < 1e-6, `${length({ conics })} vs ${total}`);
});

test("admits no length for a failed source, a zero scale or a nonpositive tolerance", (): void => {
  const source = prepare(box, shoulders);
  assert.equal(length({ conics: { quarters: [], failure: "refused" } }), null);
  assert.equal(length(source, [1, 0]), null);
  assert.equal(length(source, [1, 1], 0), null);
});
