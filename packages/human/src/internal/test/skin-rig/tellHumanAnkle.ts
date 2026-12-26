/**
 * Print how far the skins of the leg and of the foot stand from the ankle joint of test people, on level cuts from
 * under the ankle bones to above them, in millimetres.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanAnkle.ts averageWoman`
 * from packages/human. The foot has to lie inside the leg above the join.
 */
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { drawHumanTestBody } from "./drawHumanTestBody";

/** Ways out from the joint: x is the outer side of the left leg and z the front. */
const WAYS = { outside: [1, 0], "outer front": [Math.SQRT1_2, Math.SQRT1_2], front: [0, 1], inside: [-1, 0], back: [0, -1], "outer back": [Math.SQRT1_2, -Math.SQRT1_2] } as const;
/** Heights of the cuts above the joint. */
const LEVELS: readonly number[] = [-30, -20, -10, 0, 10, 20, 30, 45];

function tell(name: keyof typeof HUMAN_TEST_PEOPLE): void {
  const { joints, body, sketches } = drawHumanTestBody(HUMAN_TEST_PEOPLE[name].params);
  const joint: AutoMovieVector3Tuple = joints.leftFoot!;
  console.log(`${name}: joint at ${joint[1].toFixed(1)}, ankle bones ${body.bimalleolarBreadth!.toFixed(1)}, girth ${body.ankleCircumference.toFixed(1)}; leg / foot`);
  for (const level of LEVELS) {
    const [leg, foot]: string[][] = [sketches.leg!, sketches.foot!].map((sketch) => {
      const cut: readonly Segment[] = cutRows(sketch, joint[1] + level);
      return Object.values(WAYS).map((way) => reach(cut, joint, way));
    });
    console.log(`${level}: ${Object.keys(WAYS).map((way, i) => `${way} ${leg![i]} / ${foot![i]}`).join(", ")}`);
  }
}

type Point = readonly [number, number];
type Segment = readonly [Point, Point];

/** Where a level plane crosses the quadrilaterals between the rows of a sketch. */
function cutRows({ rows }: IHumanSkinSketch, height: number): Segment[] {
  return rows.slice(1).flatMap((row, i) => row.flatMap((_, j): Segment[] => {
    const next: number = (j + 1) % row.length;
    const [a, b, c, d]: AutoMovieVector3Tuple[] = [rows[i]![j]!, rows[i]![next]!, row[next]!, row[j]!];
    return [[a!, b!, c!], [a!, c!, d!]].flatMap((face): Segment[] => {
      const hits: Point[] = face.flatMap((p, k): Point[] => {
        const q: AutoMovieVector3Tuple = face[(k + 1) % 3]!;
        if (p[1] < height === q[1] < height) return [];
        const t: number = (height - p[1]) / (q[1] - p[1]);
        return [[p[0] + t * (q[0] - p[0]), p[2] + t * (q[2] - p[2])]];
      });
      return hits.length === 2 ? [[hits[0]!, hits[1]!]] : [];
    });
  }));
}

/** Farthest crossing of a ray from the joint. */
function reach(cut: readonly Segment[], [x, , z]: AutoMovieVector3Tuple, [dx, dz]: Point): string {
  const ways: number[] = cut.flatMap(([[ax, az], [bx, bz]]): number[] => {
    const [a, b]: [number, number] = [(ax - x) * dz - (az - z) * dx, (bx - x) * dz - (bz - z) * dx];
    if (a < 0 === b < 0) return [];
    const t: number = a / (a - b);
    const way: number = (ax + t * (bx - ax) - x) * dx + (az + t * (bz - az) - z) * dz;
    return way > 0 ? [way] : [];
  });
  return ways.length ? Math.max(...ways).toFixed(1) : "-";
}

for (const name of process.argv.slice(2)) tell(name as keyof typeof HUMAN_TEST_PEOPLE);
