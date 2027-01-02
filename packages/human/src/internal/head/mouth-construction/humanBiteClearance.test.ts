import type { IAutoMovieHumanToothPlacement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_MOUTH_CLOSED } from "../mouth/HUMAN_MOUTH_CLOSED";
import { humanBiteClearance } from "./humanBiteClearance";

/** One upright incisor placement on the +Z side for bite-clearance tests, mm. */
function incisor(
  jaw: "upper" | "lower",
  neckY: number,
  height: number = 10,
): IAutoMovieHumanToothPlacement {
  return {
    name: `${jaw}.right.centralIncisor`,
    crown: { name: "centralIncisor", width: 8, height, depth: 7, neck: 6, kind: "incisor" },
    jaw,
    side: "right",
    neck: [0, neckY, 5],
    axis: [0, jaw === "upper" ? -1 : 1, 0],
    along: [0, 0, 1],
    out: [1, 0, 0],
  };
}

describe("humanBiteClearance", (): void => {
  test("a reflected plane must clear the actual crowns on the other side", () => {
    const upper = incisor("upper", 10);
    const lower = incisor("lower", -7.5);
    const left: IAutoMovieHumanToothPlacement[] = [
      { ...upper, name: "upper.left.centralIncisor", side: "left", neck: [0, 10, -5] },
      { ...lower, name: "lower.left.centralIncisor", side: "left", neck: [0, -8.5, -5] },
    ];
    const aligned = humanBiteClearance(left);
    // The right pair has greater vertical overlap in both trials. Moving
    // its lower incisor forward changes which pair sets the drop.
    for (const x of [2, 1]) {
      lower.neck = [x, -7.5, 5];
      const offset = humanBiteClearance([upper, lower]);
      assert.ok(x === 2 ? offset < aligned : offset > aligned);
      assert.equal(humanBiteClearance([upper, lower, ...left]), Math.max(aligned, offset));
    }
  });

  test.each([4, 8])("skips %i unopposed crowns but preserves frame checks and a restored bite", (n) => {
    let bounds = 0;
    const free = Array.from({ length: n }, (_, i): IAutoMovieHumanToothPlacement => {
      const p = incisor("upper", 10);
      return {
        ...p, get neck(): IAutoMovieHumanToothPlacement["neck"] {
          ++bounds;
          return [0, 10, 5 + 10 * i];
        },
      };
    });
    const opponent = incisor("lower", -8.5);
    const missing = { ...opponent, crown: { ...opponent.crown, missing: true } };
    const opposite = { ...opponent, side: "left" as const };
    assert.equal(humanBiteClearance([...free, opposite, missing]), 0);
    const before = bounds;
    assert.equal(humanBiteClearance([...free, opponent]), humanBiteClearance([incisor("upper", 10), opponent]));
    assert.ok(bounds > before);
    bounds = 0;
    assert.equal(humanBiteClearance(free), 0);
    assert.throws(() => humanBiteClearance([{ ...opponent, out: opponent.axis }]), /labial direction/);
    assert.deepEqual({ before, after: bounds }, { before: 0, after: 0 });
  });

  test("returns zero for separated opposing crowns and separates overlapping crowns along Y", (): void => {
    // Upper edge at y = 0 (neck 10, height 10 down); lower edge at y = -2 (neck -12, height 10 up) -> 2 mm clear.
    assert.equal(humanBiteClearance([incisor("upper", 10), incisor("lower", -12)]), 0);

    // Lower tip penetrates upper tip by 1.5 mm (upper edge at y = 0, lower edge at y = +1.5).
    // With radius = HUMAN_MOUTH_CLOSED (0.02 mm) on each crown, clearing both widened hulls requires
    // 1.5 + 2 * HUMAN_MOUTH_CLOSED = 1.54 mm, bracketed by bisection to within HUMAN_MOUTH_CLOSED.
    const overlap: number = 1.5;
    const drop: number = humanBiteClearance([incisor("upper", 10), incisor("lower", -10 + overlap)]);
    const expected: number = overlap + 2 * HUMAN_MOUTH_CLOSED;
    assert.ok(
      drop >= expected - 1e-6 && drop <= expected + HUMAN_MOUTH_CLOSED + 1e-6,
      `expected drop in [${expected}, ${expected + HUMAN_MOUTH_CLOSED}] mm, got ${drop} mm`,
    );

    // Laterally disjoint extra crown must not change clearance.
    const farLower: IAutoMovieHumanToothPlacement = {
      ...incisor("lower", -8),
      name: "lower.right.secondMolar",
      neck: [-40, -8, 30],
    };
    const withDisjoint: number = humanBiteClearance([
      incisor("upper", 10),
      incisor("lower", -10 + overlap),
      farLower,
    ]);
    assert.equal(withDisjoint, drop);

    // The bite is symmetric, so the mirrored crowns and those apart from it add nothing.
    const leftMirror: IAutoMovieHumanToothPlacement = {
      ...incisor("upper", 10),
      name: "upper.left.centralIncisor",
      side: "left",
      neck: [0, 10, -5],
    };
    const manyDisjointLowers: IAutoMovieHumanToothPlacement[] = Array.from(
      { length: 8 },
      (_: unknown, k: number): IAutoMovieHumanToothPlacement => ({
        ...incisor("lower", -8),
        name: `lower.right.disjoint${k}`,
        neck: [-25 - k * 12, -8, 12 + k * 4],
      }),
    );
    const dropWithMany: number = humanBiteClearance([
      incisor("upper", 10),
      leftMirror,
      incisor("lower", -10 + overlap),
      ...manyDisjointLowers,
    ]);
    assert.strictEqual(dropWithMany, drop);

    // In-place mutation of a previously disjoint lower crown into deeper
    // overlap must immediately increase the computed clearance drop.
    const mutableLower: IAutoMovieHumanToothPlacement = {
      ...farLower,
      neck: [-40, -8, 30],
    };
    const beforeShift: number = humanBiteClearance([
      incisor("upper", 10),
      mutableLower,
    ]);
    assert.strictEqual(beforeShift, 0);
    mutableLower.neck = [0, -7, 5];
    const afterShift: number = humanBiteClearance([
      incisor("upper", 10),
      mutableLower,
    ]);
    assert.ok(
      afterShift > drop,
      `in-place neck mutation into 3 mm overlap must exceed 1.5 mm drop (${drop}), got ${afterShift}`,
    );
  });

  test("symmetric bites skip bounding mirrored left crowns while preserving exact clearance and asymmetric control", (): void => {
    const upperRight = incisor("upper", 10);
    const lowerRight = incisor("lower", -8.5);
    let leftCrownNeckReads: number = 0;
    const makeLeft = (base: IAutoMovieHumanToothPlacement, shiftX: number): IAutoMovieHumanToothPlacement => ({
      ...base,
      name: base.name.replace(".right.", ".left."),
      side: "left",
      get neck(): IAutoMovieHumanToothPlacement["neck"] {
        ++leftCrownNeckReads;
        return [shiftX, base.neck[1], -base.neck[2]];
      },
    });
    // Symmetric bite: mirroredJaw reads left neck once per tooth for verification, then skips crown bounding.
    const symDrop: number = humanBiteClearance([
      upperRight,
      makeLeft(upperRight, 0),
      lowerRight,
      makeLeft(lowerRight, 0),
    ]);
    const symReads: number = leftCrownNeckReads;
    const expected: number = 1.5 + 2 * HUMAN_MOUTH_CLOSED;
    assert.ok(
      symDrop >= expected - 1e-6 && symDrop <= expected + HUMAN_MOUTH_CLOSED + 1e-6,
      `expected drop in [${expected}, ${expected + HUMAN_MOUTH_CLOSED}] mm, got ${symDrop} mm`,
    );

    // Positive control: asymmetric left crown breaks symmetry and must bound both sides.
    leftCrownNeckReads = 0;
    const asymDrop: number = humanBiteClearance([
      upperRight,
      makeLeft(upperRight, 0),
      lowerRight,
      makeLeft(lowerRight, 0.5),
    ]);
    assert.ok(asymDrop >= expected - 1e-6 && asymDrop <= expected + HUMAN_MOUTH_CLOSED + 1e-6);
    assert.ok(leftCrownNeckReads > symReads);
  });
});
