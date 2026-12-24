import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { humanSkeletonMathFromAxisAngle } from "../kinematics/skeleton-math/humanSkeletonMathFromAxisAngle";
import { humanSkeletonMathRotate } from "../kinematics/skeleton-math/humanSkeletonMathRotate";
import type { IHumanCondyleLaw } from "./IHumanCondyleLaw";
import type { IHumanJawLaw } from "./IHumanJawLaw";
import { guideHumanJaw } from "./guideHumanJaw";

type Channel = IHumanJawLaw["channels"][number];

const LAW: IHumanJawLaw = {
  incisor: [22, -70],
  pivot: [-58, -44],
  channels: [
    { channel: "jawOpen", axis: [0, 0, -1], degrees: 20, slide: [0, 0, 0] },
    { channel: "jawLeft", axis: [0, 0, -1], degrees: 0, slide: [4, -1, -6] },
    { channel: "jawRight", axis: [0, 0, -1], degrees: 0, slide: [4, -1, 6] },
    { channel: "jawForward", axis: [0, 0, -1], degrees: 0, slide: [8, -1, 0] },
  ],
};
const CONDYLES: IHumanCondyleLaw = {
  centre: [0.2, 32.4], width: 100, slope: 48, straight: 5, end: 11, inward: 8,
};

/** How far a channel carries a point given from the eyes' midpoint. */
function shift(row: Channel, p: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const arm: AutoMovieVector3Tuple = [p[0] - LAW.pivot[0], p[1] - LAW.pivot[1], p[2]];
  const turned: AutoMovieVector3Tuple = humanSkeletonMathRotate(
    humanSkeletonMathFromAxisAngle([...row.axis], row.degrees), arm,
  );
  return [
    turned[0] - arm[0] + row.slide[0],
    turned[1] - arm[1] + row.slide[1],
    turned[2] - arm[2] + row.slide[2],
  ];
}

function condyle(side: 1 | -1): AutoMovieVector3Tuple {
  return [
    LAW.pivot[0] + CONDYLES.centre[0],
    LAW.pivot[1] + CONDYLES.centre[1],
    (side * CONDYLES.width) / 2,
  ];
}

describe("guideHumanJaw", (): void => {
  const [open, left, right, forward] =
    guideHumanJaw(LAW, CONDYLES).channels as [Channel, Channel, Channel, Channel];

  test("keeps the opening and the protrusion", (): void => {
    assert.deepEqual(open, LAW.channels[0]);
    assert.deepEqual(forward, LAW.channels[3]);
  });

  test("carries the incisors as far aside as the law does", (): void => {
    const incisor: AutoMovieVector3Tuple = [...LAW.incisor, 0];
    assert.ok(Math.abs(shift(left, incisor)[2] + 6) < 1e-5);
    assert.ok(Math.abs(shift(right, incisor)[2] - 6) < 1e-5);
  });

  test("glides the far condyle along its path and holds the near one in line", (): void => {
    const [x, y, z]: AutoMovieVector3Tuple = shift(left, condyle(1));
    const length: number = Math.hypot(x, y);
    assert.ok(x > 0 && y < 0);
    // On the straight part the path falls at its angle.
    if (length <= CONDYLES.straight)
      assert.ok(Math.abs(Math.atan2(-y, x) - (CONDYLES.slope * Math.PI) / 180) < 1e-9);
    else assert.ok(-y / x < Math.tan((CONDYLES.slope * Math.PI) / 180));
    assert.ok(Math.abs(-z / x - Math.tan((CONDYLES.inward * Math.PI) / 180)) < 1e-9);
    const near: AutoMovieVector3Tuple = shift(left, condyle(-1));
    assert.ok(Math.abs(near[0]) < 1e-9 && Math.abs(near[1]) < 1e-9);
    assert.ok(Math.abs(near[2]) < Math.abs(z));
  });

  test("turns the two sides as mirror images", (): void => {
    for (const p of [[22, -70, 0], [0, -60, 25], condyle(1)] as AutoMovieVector3Tuple[]) {
      const [x, y, z]: AutoMovieVector3Tuple = shift(left, p);
      const [mx, my, mz]: AutoMovieVector3Tuple = shift(right, [p[0], p[1], -p[2]]);
      assert.ok(Math.hypot(x - mx, y - my, z + mz) < 1e-9);
    }
  });

  test("lowers every tooth of the row", (): void => {
    for (const z of [-28, 0, 28]) assert.ok(shift(left, [0, -65, z])[1] < 0);
  });

  test("ends a side shift with the condyle's path and names it", (): void => {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const [far] = guideHumanJaw({
      ...LAW,
      channels: [{ channel: "jawLeft", axis: [0, 0, -1], degrees: 0, slide: [0, 0, -40] }],
    }, CONDYLES, notes).channels as [Channel];
    const aside: number = -shift(far, [...LAW.incisor, 0])[2];
    assert.ok(aside > 6 && aside < 40);
    assert.equal(notes.length, 1);
    assert.match(notes[0]!.detail, new RegExp(`40\\.0 mm.*${aside.toFixed(1)} mm`, "u"));
  });
});
