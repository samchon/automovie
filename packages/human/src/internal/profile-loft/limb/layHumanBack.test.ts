import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { frameHumanLimb } from "./frameHumanLimb";
import { layHumanBack } from "./layHumanBack";

/** An upright spine, so that a place is a height. */
const HEIGHT: number = 500;
const frame: ReturnType<typeof frameHumanLimb> = frameHumanLimb([[0, 0, 0], [0, HEIGHT, 0]], [0, 0, 1]);
const WAIST: AutoMovieVector3Tuple = [0, 100, -60];
const NAPE: AutoMovieVector3Tuple = [0, 480, -50];
/** Longer than the straight line between the two points by the mean of 1,774 men, 412 mm over 385 mm of height. */
const TAPE: number = 407;
/** A tailor reads a tape to a millimetre. */
const READ: number = 1;
/** A calliper reads a tenth of a millimetre. */
const CALLIPER: number = 0.1;

/** A nape straight over the waist, so that the flattest back is the straight line. */
const OVER: AutoMovieVector3Tuple = [0, NAPE[1], WAIST[2]];

const lay = (tape: number, waistHeight: number = WAIST[1], nape: AutoMovieVector3Tuple = NAPE): ((place: number) => number | undefined) =>
  layHumanBack(frame, WAIST, nape, { backNeckToWaist: tape, waistHeight });

/** The back from just over the waist to just under cervicale. */
const course = (back: (place: number) => number | undefined): AutoMovieVector3Tuple[] => Array.from({ length: 200 }, (_, i) => {
  const height: number = WAIST[1] + (NAPE[1] - WAIST[1]) * (i + 0.5) / 200;
  return [0, height, back(height / HEIGHT)!];
});
const chord = (height: number): number => WAIST[2] + (NAPE[2] - WAIST[2]) * (height - WAIST[1]) / (NAPE[1] - WAIST[1]);

describe("layHumanBack", (): void => {
  test("runs from the waist to cervicale over the length of the person's tape", (): void => {
    const points: AutoMovieVector3Tuple[] = [WAIST, ...course(lay(TAPE)), NAPE];
    const length: number = points.slice(1).reduce((sum, point, i) => sum + V.norm(V.sub(point, points[i]!)), 0);
    assert.ok(Math.abs(length - TAPE) <= READ, `${length} for ${TAPE}`);
  });

  test("stands out once, farthest two thirds of the way up", (): void => {
    const out: number[] = course(lay(TAPE)).map(([, y, z]) => chord(y) - z);
    const far: number = out.indexOf(Math.max(...out));
    assert.ok(Math.abs((far + 0.5) / 200 - 2 / 3) < 0.01, `farthest at ${(far + 0.5) / 200}`);
    assert.ok(out.every((one, i) => i === 0 || (i <= far ? one >= out[i - 1]! : one <= out[i - 1]!)));
  });

  test("stands out farther with a longer tape", (): void => {
    const [near, far]: number[] = [TAPE, TAPE + 10].map((tape) => Math.min(...course(lay(tape)).map(([, , z]) => z)));
    assert.ok(far! < near! - READ, `${far} behind ${near}`);
  });

  test("shares the person's tape by the height between the ends that it has", (): void => {
    // The same person's tape to a waist half as far below cervicale is half as long.
    const [whole, half]: number[][] = [lay(TAPE), lay(TAPE / 2, (WAIST[1] + NAPE[1]) / 2)].map((back) => course(back).map(([, , z]) => z));
    assert.ok(whole!.every((z, i) => Math.abs(z - half![i]!) <= CALLIPER));
  });

  test("leaves the waist upright and turns once under a nape far before it", (): void => {
    const ahead: number[] = course(lay(TAPE + 20, WAIST[1], [0, NAPE[1], WAIST[2] + 80])).map(([, , z]) => z - WAIST[2]);
    assert.ok(Math.max(...ahead.slice(0, 100)) <= CALLIPER, `${Math.max(...ahead.slice(0, 100))} before the hollow`);
    const far: number = ahead.indexOf(Math.min(...ahead));
    assert.ok(ahead.every((one, i) => i === 0 || (i <= far ? one <= ahead[i - 1]! : one >= ahead[i - 1]!)));
  });

  test("lies on the straight line where the tape is no longer than that", (): void => {
    assert.ok(course(lay(300, WAIST[1], OVER)).every(([, , z]) => Math.abs(z - WAIST[2]) <= CALLIPER));
  });

  test("leaves the straight line without a jump as the tape grows", (): void => {
    // An arc of this height over its chord takes 3.04 times the square of its depth, over that height, of tape.
    const straight: number = V.norm(V.sub(OVER, WAIST));
    for (const more of [0.05, 0.2, 0.45, 0.55, 1]) {
      const deep: number = Math.max(...course(lay(straight + more, WAIST[1], OVER)).map(([, , z]) => WAIST[2] - z));
      const stated: number = Math.sqrt(more * (NAPE[1] - WAIST[1]) / 3.04);
      assert.ok(Math.abs(deep - stated) <= CALLIPER, `${deep} for ${stated} at ${more}`);
    }
  });

  test("has no place below the waist and none over cervicale", (): void => {
    const back: (place: number) => number | undefined = lay(TAPE);
    assert.deepEqual([(WAIST[1] - 5) / HEIGHT, (NAPE[1] + 5) / HEIGHT].map(back), [undefined, undefined]);
  });
});
