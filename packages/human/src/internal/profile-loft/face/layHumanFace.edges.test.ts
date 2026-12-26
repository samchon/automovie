import assert from "node:assert/strict";

import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinNode } from "../IHumanSkinNode";
import { buildHumanSurface } from "../buildHumanSurface";
import { layHumanTrunk } from "../limb/layHumanTrunk";
import { drawHumanHead } from "./drawHumanHead";
import { drawHumanLids } from "./drawHumanLids";
import { drawHumanLips } from "./drawHumanLips";
import { drawHumanNose } from "./drawHumanNose";
import { layHumanFace } from "./layHumanFace";

type Name = "averageWoman" | "averageMan";
type Laid = ReturnType<typeof layHumanFace>;

function lay(name: Name): Laid {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const measures: ReturnType<typeof humanBodyAnatomyResolve> = humanBodyAnatomyResolve(params);
  const joints: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(params);
  return layHumanFace(joints, measures, humanHeadAnatomyResolve(params, measures), layHumanTrunk(joints, measures).neck, []);
}

/** The node of the whole skin in which the nose stands on the face. */
function noseOn(node: IHumanSkinNode = HUMAN_SKIN_ASSEMBLY): IHumanSkinNode | undefined {
  if (typeof node === "string") return undefined;
  const children: readonly IHumanSkinNode[] = node.type === "pair" ? [node.child] : node.children;
  return children.includes("nose") ? node : children.reduce<IHumanSkinNode | undefined>((found, child) => found ?? noseOn(child), undefined);
}

/** The foremost skin of the face with its nose, over and ahead of the subnasale, in the joined skin. */
function depth({ head, lids, mouth }: Laid): (left: number, up: number) => number {
  const { subnasale } = head.landmarks;
  const { positions, indices } = buildHumanSurface(noseOn()!, {
    head: drawHumanHead(head, lids, mouth), lids: { ...drawHumanLids(head, lids[0]), half: lids[0].half[0] },
    lips: drawHumanLips(head, mouth), nose: drawHumanNose(head.nose),
  });
  // Metres forward, up and right.
  const faces: AutoMovieVector3Tuple[][] = [];
  for (let i: number = 0; i < indices.length; i += 3) {
    const face: AutoMovieVector3Tuple[] = [0, 1, 2].map((k) => {
      const id: number = 3 * indices[i + k]!;
      return [-1000 * positions[id + 2]!, 1000 * positions[id + 1]! - subnasale[1], 1000 * positions[id]! - subnasale[2]];
    });
    if (face.some(([x, , z]) => x > -1 && z > -45)) faces.push(face);
  }
  return (left, up) => {
    let foremost: number = -Infinity;
    for (const [[ax, ay, az], [bx, by, bz], [cx, cy, cz]] of faces as [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple][]) {
      const area: number = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (area === 0) continue;
      const [v, w]: [number, number] = [((left - ax) * (cy - ay) - (up - ay) * (cx - ax)) / area, ((bx - ax) * (up - ay) - (by - ay) * (left - ax)) / area];
      if (v >= 0 && w >= 0 && v + w <= 1) foremost = Math.max(foremost, az + v * (bz - az) + w * (cz - az));
    }
    return foremost;
  };
}

/** Degrees by which a line turns at each of its inner points. */
function turnsOf(line: readonly number[], step: number): number[] {
  const leans: number[] = line.slice(1).map((ahead, i) => AutoMovieGeometryMath.atan2(line[i]! - ahead, step) * 180 / Math.PI);
  return leans.slice(1).map((lean, i) => lean - leans[i]!);
}

/** Heights over the subnasale, on the upper lip. */
const LEVELS: readonly number[] = [-9, -5];
const STEP: number = 2;

test.each(["averageWoman", "averageMan"] as const)("no edge runs down the upper lip of %s beside the philtrum", (name: Name): void => {
  const at = depth(lay(name));
  const found: string[] = LEVELS.flatMap((up): string[] => {
    const line: number[] = Array.from({ length: 23 }, (_, i) => at(STEP * i, up));
    const turns: number[] = turnsOf(line, STEP);
    // ESTIMATE: a ridge with a radius of 4 mm turns by 29 degrees over 2 mm.
    return turns.every((turn) => Math.abs(turn) < 30) ? [] : [`${up}: ${line.map((ahead) => ahead.toFixed(1)).join(" ")}; turns ${turns.map((turn) => turn.toFixed(0)).join(" ")}`];
  });
  assert.deepEqual(found, []);
});

test.each(["averageWoman", "averageMan"] as const)("no band runs across the chin of %s", (name: Name): void => {
  const { head } = lay(name);
  const { stomion, menton } = head.landmarks;
  // In the middle lies the hollow under the lip. It has run out before the corner of the mouth, and past that the cheek begins.
  const found: string[] = [16, 20, 24].flatMap((left): string[] => {
    const line: number[] = Array.from({ length: 14 }, (_, i) => head.front(left, stomion[1] - 10 - 3 * i)).filter((_, i) => stomion[1] - 10 - 3 * i > menton[1] + 6);
    const turns: number[] = turnsOf(line, 3);
    // ESTIMATE: a round of 10 mm turns by 17 degrees over 3 mm.
    return turns.every((turn) => Math.abs(turn) < 17) ? [] : [`${left} aside, from 10 under the lips down by 3: ${line.map((ahead) => (ahead - head.landmarks.subnasale[2]).toFixed(1)).join(" ")}; turns ${turns.map((turn) => turn.toFixed(0)).join(" ")}`];
  });
  assert.deepEqual(found, []);
});

test.each(["averageWoman", "averageMan"] as const)("the wing of the nose of %s ends in a round rim", (name: Name): void => {
  const { head: { nose } } = lay(name);
  const body = AutoMovieGeometryLoftAssembly.prepareDistance(drawHumanNose(nose))!;
  // The underside of the wing halfway through its thickness, and its side a radius over that.
  const lowest = (left: number): number => AutoMovieGeometryMath.bracketedRoot((over: number): number => body(nose.place(left, -0.06 * nose.long, -over)), -3, 0.25 * nose.long, 0.01);
  const [inner, outer] = [nose.half - nose.rim, nose.half - 0.3 * nose.rim].map(lowest) as [number, number];
  // On a circle the second place lies 0.29 of the radius higher than the first, on an edge no higher, and on a slant of an eighth of a turn 0.7.
  assert.ok(outer - inner > 0.15 * nose.rim && outer - inner < 0.7 * nose.rim, `under the middle of the rim ${inner.toFixed(2)}, near its side ${outer.toFixed(2)}, radius ${nose.rim.toFixed(2)}`);
});

test.each(["averageWoman", "averageMan"] as const)("the side of %s widens from the neck to the jaw without a ring", (name: Name): void => {
  const { head: { tube, carry, tragion } } = lay(name);
  const line: AutoMovieVector3Tuple[] = Array.from({ length: 40 }, (_, i) => carry(tube.at(0.6 + 0.025 * i, 0))).filter(([, y]) => y < tragion[1]);
  const lowest: number = line.reduce((least, [x], i) => (x < line[least]![0] ? i : least), 0);
  // From the narrowest place on the side only widens. ESTIMATE: a tenth of a millimetre is not seen.
  assert.ok(line.slice(lowest + 1).every(([x], i) => x > line[lowest + i]![0] - 0.1), line.map(([x, y]) => `${y.toFixed(0)}:${x.toFixed(1)}`).join(" "));
});
