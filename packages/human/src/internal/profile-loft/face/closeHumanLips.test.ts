import assert from "node:assert/strict";
import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanHeadIdentity, IAutoMovieHumanMouth } from "@automovie/interface";
import { describe, test } from "vitest";

import { humanMouthCreate } from "../../head/mouth/humanMouthCreate";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanMouth } from "./IHumanMouth";
import { closeHumanLips } from "./closeHumanLips";
import { drawHumanLipSlit } from "./drawHumanLipSlit";
import { drawHumanLips } from "./drawHumanLips";
import { sealHumanLips } from "./sealHumanLips";
import { sketchHumanOralLining } from "./sketchHumanOralLining";

const WIDTH: number = 50;
const HEAD: Pick<IHumanHead, "front" | "stomion" | "landmarks"> = {
  front: () => 140, stomion: 1500,
  landmarks: {
    labraleSuperius: [0, 1508, 140], stomion: [0, 1500, 140], labraleInferius: [0, 1490, 140],
  } as unknown as IHumanHead["landmarks"],
};

function close(mouth: Partial<IAutoMovieHumanMouth> = {}): IHumanMouth {
  return closeHumanLips(HEAD, {
    face: { mouth: { width: WIDTH, upperVermilionHeight: 8, lowerVermilionHeight: 10, ...mouth } },
  } as IAutoMovieHumanHeadIdentity);
}

/** Height of the line between the lips under stomion. */
function below(mouth: IHumanMouth, side: number): number {
  return 1500 - mouth.contact(side)[0];
}

/** Heights of the upper border over its middle from there to halfway out. */
function bow(mouth: IHumanMouth): number[] {
  const middle = mouth.border(0, "upper")[0];
  return Array.from({ length: 51 }, (_, i) => mouth.border(i / 100, "upper")[0] - middle);
}

describe("closeHumanLips", () => {
  test.each([10, 16])("the slit enters the lining on both sides beneath a %i mm lip and stays open behind the seal", (upperLipThickness) => {
    const lips = close();
    // A short section of the dental arch spans both central incisors.
    // Use the actual mouth construction and its independent lining loft.
    const { mouth } = humanMouthCreate({
      stomion: 1500, width: 25, upper: 8, lower: 10, subnasale: 1520,
      menton: [125, 1445], cervical: [95, 1445], sex: 0, accuracy: 0.00025,
      gonion: 40, jaw: [50, 1520], contact: lips.middle, front: HEAD.front,
      dentition: { upperLipThickness },
    });
    const inside = AutoMovieGeometryLoftAssembly.prepareDistance(sketchHumanOralLining(mouth, 0.00025));
    const slit = drawHumanLipSlit(lips, upperLipThickness);
    for (const x of [-2.5, 0, 2.5]) {
      const row = slit.rows.find((points) => points[0]![0] === x)!;
      assert.ok(inside(row[0]!) > 0);
      assert.ok(inside(row[row.length / 2]!) < 0, `No connection at ${x} mm`);
      const positions = Float64Array.from(row.flatMap(([left, up, ahead]) => [ahead / 1000, up / 1000, -left / 1000]));
      const separation = (i: number): number =>
        1000 * (positions[3 * i + 1]! - positions[3 * (row.length - i) + 1]!);
      const back = separation(5);
      assert.ok(back > separation(2));
      sealHumanLips(lips, positions);
      assert.ok(separation(2) > 0 && separation(2) < 0.01);
      assert.equal(separation(5), back);
    }
  });

  test.each([137, 140, 143])("the loft and both vermilion chords share stomion at depth %i", (ahead) => {
    const upperVermilionHeight = ahead === 140 ? 8 : Math.sqrt(73);
    const lowerVermilionHeight = ahead === 140 ? 10 : Math.sqrt(109);
    const mouth = closeHumanLips({
      ...HEAD, landmarks: { ...HEAD.landmarks, stomion: [0, HEAD.stomion, ahead] },
    }, { face: { mouth: { width: WIDTH, upperVermilionHeight, lowerVermilionHeight } } } as IAutoMovieHumanHeadIdentity);
    const [up, z] = mouth.contact(0);
    assert.deepEqual([up, z], [HEAD.stomion, ahead]);
    for (const [name, height] of [["upper", upperVermilionHeight], ["lower", lowerVermilionHeight]] as const) {
      const [y, front] = mouth.border(0, name);
      assert.ok(Math.abs(AutoMovieGeometryMath.hypot(y - up, front - z) - height) < 1e-9);
    }
    const { rows } = drawHumanLips({ front: HEAD.front, steep: () => 1 }, mouth);
    const centre = rows.find((row) => row[0]![0] === 0)!;
    assert.equal(centre.filter(([, y, front]) => y === up && front === z).length, 1);
    const shifted = drawHumanLips({ front: () => 141, steep: () => 1 }, mouth);
    const moved = shifted.rows.find((row) => row[0]![0] === 0)!;
    for (const site of [HEAD.landmarks.labraleSuperius, HEAD.landmarks.labraleInferius])
      for (const ring of [centre, moved])
        assert.ok(ring.some(([, y, front]) => y === site[1] && front === site[2]));
    assert.notDeepEqual(moved[0], centre[0]);
    for (const section of drawHumanLipSlit(mouth).rows) {
      const [x, y, front] = section[0]!;
      const lip = rows.find((row) => row[0]![0] === x)!;
      assert.ok(lip.some(([, level, depth]) => level === y && depth < front));
      const roof = section.slice(0, section.length / 2 + 1);
      assert.ok(roof.every(([, , at], i) => !i || at < roof[i - 1]![2]));
    }
  });

  test.each([8, 16])("registration reads %i intervals of the actual contact with no face depth queries", (intervals) => {
    let reads: number = 0;
    const mouth = closeHumanLips({
      ...HEAD, stomion: 100,
      landmarks: { ...HEAD.landmarks, stomion: [0, 100, 140], labraleSuperius: [0, 108, 140], labraleInferius: [0, 90, 140] },
      front: () => { ++reads; return 140; },
    }, { face: { mouth: { width: WIDTH, commissureDrop: 4, tubercleHeight: 0 } } } as IAutoMovieHumanHeadIdentity);
    const heights: number[] = Array.from({ length: intervals + 1 }, (_, i) => mouth.middle(i / intervals));
    assert.equal(reads, 0);
    for (const [i, y] of heights.entries()) {
      const side: number = i / intervals;
      assert.equal(y, 100 - 4 * side * side);
      assert.equal(mouth.contact(side)[0], y);
    }
    assert.ok(reads > 0);
  });

  test("a deeper incisor extends the parted slit without changing the seal", () => {
    const mouth = close();
    const shallow = drawHumanLipSlit(mouth, 10);
    const deep = drawHumanLipSlit(mouth, 16);
    const centre = (sketch: typeof deep) => sketch.rows.find((row) => row[0]![0] === 0)!;
    const row = centre(deep);
    assert.deepEqual(row.slice(0, 5), centre(shallow).slice(0, 5));
    assert.deepEqual(row.slice(-4), centre(shallow).slice(-4));
    assert.equal(row[row.length / 2]![2], mouth.border(0, "upper")[1] - 16);
    assert.deepEqual(deep.start, shallow.start);
    assert.deepEqual(deep.end, shallow.end);
  });

  test("drops the corners by the way the person states, whatever the tubercle", () => {
    for (const commissureDrop of [-4, 0, 6]) for (const tubercleHeight of [0, 0.6, 3])
      assert.ok(Math.abs(below(close({ commissureDrop, tubercleHeight }), 1) - commissureDrop) < 1e-6, `${commissureDrop}`);
  });

  test("hangs the middle of the upper lip by the way the person states", () => {
    const [flat, full] = [close({ tubercleHeight: 0 }), close({ tubercleHeight: 2 })];
    assert.equal(below(flat, 0), 0);
    assert.equal(below(full, 0), 0);
    // Beside the tubercle the line stands higher by its height, less the way that the fall to the corners takes back.
    assert.ok(Math.abs(below(flat, 0.5) - below(full, 0.5) - 2 * (1 - 0.25)) < 0.03);
  });

  test("raises the peaks of the bow over its middle by the height the person states", () => {
    for (const cupidsBowHeight of [0, 1, 3]) {
      const heights: number[] = bow(close({ cupidsBowHeight }));
      assert.ok(Math.abs(heights[20]! - cupidsBowHeight) < 1e-9, `${cupidsBowHeight}`);
      assert.ok(Math.max(...heights) - cupidsBowHeight < 0.15, `${cupidsBowHeight}: ${Math.max(...heights)}`);
    }
    assert.ok(Math.max(...bow(close())) > 0);
  });

  test("lays the skin round the red and the line of a person who states neither fall nor tubercle by the width of the mouth", () => {
    const [own, large]: [IHumanMouth, IHumanMouth] = [close(), close({ width: 1.2 * WIDTH })];
    for (const [now, then] of [
      [large.breadth, own.breadth], [large.lap, own.lap], [large.slit.behind(0), own.slit.behind(0)], [below(large, 1), below(own, 1)], [below(large, 0.3), below(own, 0.3)],
    ] as const)
      assert.ok(Math.abs(now - 1.2 * then) < 1e-9);
  });

  test("leaves the lower border and the middle of the upper one to their own measures", () => {
    for (const mouth of [close(), close({ cupidsBowHeight: 3 }), close({ tubercleHeight: 2 })]) {
      assert.equal(mouth.border(0, "upper")[0], 1508);
      assert.equal(mouth.border(0, "lower")[0], 1490);
    }
  });
});
