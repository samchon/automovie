import assert from "node:assert/strict";
import { nclose, vclose } from "@automovie/config";
import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";
import { test } from "vitest";

import { GAIT_BODY } from "../test/human-gait/GAIT_BODY";
import { standGait } from "../test/human-gait/standGait";
import type { IGaitFootprint } from "./IGaitFootprint";
import type { IGaitLeg } from "./IGaitLeg";
import { layFootprints } from "./layFootprints";
import { soleHeading } from "./soleHeading";

const { spacing, toeOut } = GAIT_BODY;

function point(x: number, z: number): IAutoMovieVector3 {
  return { x, y: 0, z };
}
function lay(legs: readonly IGaitLeg[], arrival?: number, extra: { shortest?: boolean; lead?: AutoMovieHumanSide; step?: number } = {}): IGaitFootprint[] {
  return layFootprints({
    entry: standGait(), body: GAIT_BODY, legs, step: extra.step ?? 0.7, shortest: extra.shortest ?? false,
    width: 0.1, turn: 1, ...(extra.lead && { lead: extra.lead }), ...(arrival !== undefined && { arrival }),
  });
}
function neutral(print: IGaitFootprint): number {
  return soleHeading(print.place) - (print.side === "left" ? toeOut : -toeOut);
}
function sides(prints: readonly IGaitFootprint[]): string {
  return prints.map((print: IGaitFootprint): string => print.side[0]!).join("");
}

test("a straight leg alternates the feet over equal advances and closes level", () => {
  const prints = lay([{ to: point(0, 2.8) }]);
  assert.equal(sides(prints), "rlrlr");
  [0.7, 1.4, 2.1, 2.8, 2.8].forEach((z: number, k: number) => assert.ok(nclose(prints[k]!.place.position.z, z, 1e-12)));
  // The stride runs on narrower lines than the stance both ends rest in.
  assert.ok(nclose(prints[0]!.place.position.x, -0.05, 1e-12));
  assert.ok(nclose(prints[1]!.place.position.x, 0.05, 1e-12));
  assert.ok(nclose(prints[3]!.place.position.x, spacing / 2, 1e-12));
  assert.ok(nclose(prints[4]!.place.position.x, -spacing / 2, 1e-12));
  assert.ok(prints.every((print) => nclose(neutral(print), 0, 1e-9)));
});

test("a leg rounds to the nearest whole step, and explicit steps take the fewest", () => {
  assert.equal(lay([{ to: point(0, 2.9) }]).length, 5);
  assert.equal(lay([{ to: point(0, 2.9) }], undefined, { shortest: true, lead: "left" }).length, 6);
  // A whole multiple of the length adds no step from rounding.
  const exact = lay([{ to: point(0, 2.1) }], undefined, { shortest: true, lead: "left", step: 0.3 });
  assert.equal(sides(exact), "lrlrlrlr");
});

test("the foot that stands behind goes first", () => {
  const entry = standGait();
  const staggered = { ...entry, feet: { ...entry.feet, left: { ...entry.feet.left, position: point(0.1, -0.4) } } };
  const prints = layFootprints({ entry: staggered, body: GAIT_BODY, legs: [{ to: point(0, 1.4) }],
    step: 0.7, shortest: false, width: 0.1, turn: 1 });
  // The middle between the soles has 1.6 m to go: three steps within 0.754 m.
  assert.equal(sides(prints), "lrlr");
});

test("a walk across the facing leads with the near foot and never crosses", () => {
  for (const [x, first] of [[0.9, "l"], [-0.9, "r"]] as const) {
    const prints = lay([{ to: point(x, 0), facing: () => 0 }]);
    const other: string = first === "l" ? "r" : "l";
    assert.equal(sides(prints), (first + other).repeat(prints.length / 2));
    for (let k = 1; k < prints.length; ++k) {
      const left = prints[k]!.side === "left" ? prints[k]! : prints[k - 1]!;
      const right = prints[k]!.side === "left" ? prints[k - 1]! : prints[k]!;
      assert.ok(left.place.position.x - right.place.position.x >= spacing - 1e-12);
      // 20 degrees to either side of a 0.93 m leg.
      assert.ok(left.place.position.x - right.place.position.x <= 2 * 0.93 * Math.sin(Math.PI / 9) + 1e-12);
    }
    assert.ok(prints.every((print) => nclose(neutral(print), 0, 1e-9)));
  }
  // Control: walking backward passes the feet as walking forward does.
  assert.equal(sides(lay([{ to: point(0, -1.4), facing: () => 0 }])), "rlr");
});

test("a turn in place takes the published number of steps, inner foot first", () => {
  // Khobkhun, Hollands and Richards 2022: about 2, 2.75 and 3.25 steps for
  // turns of 90, 135 and 180 degrees, 74 to 95 degrees each.
  for (const [angle, mean] of [[90, 2], [135, 2.75], [180, 3.25]] as const) for (const sign of [1, -1] as const) {
    if (sign < 0 && angle === 180) continue;
    const prints = lay([], sign * angle);
    assert.equal(prints[0]!.side, sign > 0 ? "left" : "right");
    assert.ok(Math.abs(prints.length - mean) <= 1.25, `${angle}: ${prints.length}`);
    const last = prints.slice(-2);
    assert.deepEqual(new Set(last.map((print) => print.side)), new Set(["left", "right"]));
    for (const print of last) assert.ok(nclose(Math.cos((neutral(print) - angle * sign) * Math.PI / 180), 1, 1e-12));
    const a = last[0]!.place.position, b = last[1]!.place.position;
    assert.ok(vclose({ x: (a.x + b.x) / 2, y: 0, z: (a.z + b.z) / 2 }, point(0, 0), 1e-12));
  }
  assert.equal(lay([], 0).length, 0);
});

test("a small corner is taken in stride and a large one adds steps in place", () => {
  const straight = lay([{ to: point(0, 1.4) }, { to: point(0, 2.8) }]);
  const small = lay([{ to: point(0, 1.4) }, { to: point(0.7, 1.4 + 0.7 * Math.sqrt(3)) }]);
  const back = lay([{ to: point(0, 1.4) }, { to: point(0, 0) }]);
  assert.equal(small.length, straight.length);
  assert.ok(back.length > straight.length);
  // Every step alternates through the corner, and the walk ends on both feet.
  assert.equal(sides(small), "rlrlr");
  assert.ok(nclose(neutral(small.at(-1)!), 30, 1e-9));
  assert.ok(nclose(Math.abs(neutral(back.at(-1)!)), 180, 1e-9));
});

test("a mirrored route has the mirrored footprints", () => {
  const legs = (x: number): IGaitLeg[] => [{ to: point(x, 1.5) }, { to: point(3 * x, 1.2) }];
  const left = lay(legs(0.8), 100, { lead: "left" });
  const right = lay(legs(-0.8), -100, { lead: "right" });
  assert.equal(left.length, right.length);
  for (const [k, print] of left.entries()) {
    assert.notEqual(print.side, right[k]!.side);
    const { x, y, z } = right[k]!.place.position;
    assert.ok(vclose(print.place.position, { x: -x, y, z }, 1e-12));
    assert.ok(nclose(neutral(print), -neutral(right[k]!), 1e-9));
  }
});
