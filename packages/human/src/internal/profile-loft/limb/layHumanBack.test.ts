import { AutoMovieGeometryIllinois, AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { frameHumanLimb } from "./frameHumanLimb";
import { layHumanBack } from "./layHumanBack";

/** An upright spine, so that a place is a height. */
const HEIGHT: number = 500;
const frame: ReturnType<typeof frameHumanLimb> = frameHumanLimb([[0, 0, 0], [0, HEIGHT, 0]], [0, 0, 1]);
const WAIST: number = 100;
const NAPE: AutoMovieVector3Tuple = [0, 480, -50];
/** Longer than the height between the two points by the mean of 1,774 men, 412 mm over 385. */
const TAPE: number = 407;
/** A tailor reads a tape to a millimetre. */
const READ: number = 1;
/** A calliper reads a tenth of a millimetre. */
const CALLIPER: number = 0.1;

const lay = (tape: number, waistHeight: number = WAIST, sex: "female" | "male" = "male"): ((place: number) => number | undefined) =>
  layHumanBack(frame, WAIST, NAPE, { sex, backNeckToWaist: tape, waistHeight });

/** The back from the waist to just under cervicale. */
const course = (back: (place: number) => number | undefined): AutoMovieVector3Tuple[] => Array.from({ length: 200 }, (_, i) => {
  const height: number = WAIST + (NAPE[1] - WAIST) * i / 200;
  return [0, height, back(height / HEIGHT)!];
});

const lengthOf = (points: readonly AutoMovieVector3Tuple[]): number =>
  points.slice(1).reduce((sum, point, i) => sum + AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, points[i]!)), 0);

describe("layHumanBack", (): void => {
  test("a back below its rise needs no length trial and an unbracketed tape reads both ends once", () => {
    for (const tape of [0, NAPE[1] - WAIST, 1e6]) {
      let calls = 0;
      const arc = layHumanBack.solve(WAIST, NAPE, { sex: "male", backNeckToWaist: tape }, () => {
        ++calls;
      });
      const beyond = tape > NAPE[1] - WAIST;
      assert.equal(arc.deep, beyond ? (NAPE[1] - WAIST) / 2 : 0);
      assert.equal(calls, beyond ? 2 : 0);
    }
  });

  test("the same solved back serves random cuts in both directions from its three parabolas", () => {
    for (const count of [32, 64]) {
      const body = { sex: "male" as const, backNeckToWaist: TAPE, waistHeight: WAIST };
      const solved = layHumanBack.solve(WAIST, NAPE, body);
      const reads = vi.spyOn(solved, "at");
      try {
        const places = Array.from({ length: count + 1 }, (_, i) => (WAIST + (NAPE[1] - WAIST) * ((17 * i) % (count + 1)) / count) / HEIGHT);
        const expected = places.map(lay(TAPE));
        const neck = layHumanBack(frame, WAIST, NAPE, body, solved);
        const trunk = layHumanBack(frame, WAIST, NAPE, body, solved);
        assert.deepEqual(places.map(neck), expected);
        assert.deepEqual(places.slice().reverse().map(trunk).reverse(), expected);
        // Four endpoints and three midpoints suffice for both readers.
        // Only the final intersection can require another arc evaluation.
        assert.ok(reads.mock.calls.length <= 7 + 2 * (count - 1), String(reads.mock.calls.length));
        assert.ok(expected.every((v) => v !== undefined));
      } finally {
        reads.mockRestore();
      }
    }
  });

  test("a change of tape, waist height or form invalidates the shared back without moving its endpoints", () => {
    const body = { sex: "male" as const, backNeckToWaist: TAPE, waistHeight: WAIST };
    const solved = layHumanBack.solve(WAIST, NAPE, body);
    const places = [0.2, 0.35, 0.5, 0.8, 0.96];
    const first = places.map(layHumanBack(frame, WAIST, NAPE, body, solved));
    const moving: AutoMovieVector3Tuple = [...NAPE];
    const measured = layHumanBack.solve(WAIST, moving, body);
    const original = measured.at(0.5);
    moving[2] += 12;
    assert.deepEqual(measured.at(0.5), original);
    assert.deepEqual(
      places.map(layHumanBack(frame, WAIST, moving, body, measured)),
      places.map(layHumanBack(frame, WAIST, moving, body)),
    );
    for (const change of [{ backNeckToWaist: TAPE + 14 }, { waistHeight: 110 }, { sex: "female" as const }]) {
      const edited = { ...body, ...change };
      const fresh = places.map(layHumanBack(frame, WAIST, NAPE, edited));
      assert.notDeepEqual(fresh, first);
      assert.deepEqual(places.map(layHumanBack(frame, WAIST, NAPE, edited, solved)), fresh);
      assert.deepEqual(places.map(layHumanBack(frame, WAIST, NAPE, body, solved)), first);
    }
  });

  test("runs from the waist to cervicale over the length of the person's tape", (): void => {
    const length: number = lengthOf([...course(lay(TAPE)), NAPE]);
    assert.ok(Math.abs(length - TAPE) <= READ, `${length} for ${TAPE}`);
  });

  test.each([["female", 145 / 370], ["male", 184 / 420]] as const)("stands out once on a %s, farthest %f of the way down to the waist", (sex, down): void => {
    for (const tape of [TAPE, TAPE + 20]) {
      const out: number[] = course(lay(tape, WAIST, sex)).map(([, , z]) => -z);
      const far: number = out.indexOf(Math.max(...out));
      assert.ok(Math.abs(1 - far / 200 - down) < 0.01, `farthest ${1 - far / 200} down`);
      assert.ok(out.every((one, i) => i === 0 || (i <= far ? one >= out[i - 1]! : one <= out[i - 1]!)));
    }
  });

  test.each([
    ["female", 370, 145, [[19, 9.2], [38, 17.6], [57, 24.4], [76, 29.3], [94, 32.6], [112, 35], [130, 36.5], [370, -3.5]]],
    ["male", 420, 184, [[21, 9.5], [41, 19.3], [62, 28.3], [82, 35.5], [106, 41.6], [129, 46], [153, 49.1], [420, 9.6]]],
  ] as const)("runs along the mean vertebral angles of a %s back into the hollow of the waist", (sex, height, down, stated): void => {
    // The angles of PMC9774435 laid over the lengths of 10.3389/fresc.2026.1930857: how far below and behind cervicale the skin lies.
    const spine: ReturnType<typeof frameHumanLimb> = frameHumanLimb([[0, 0, 0], [0, height, 0]], [0, 0, 1]);
    // The tape whose back stands out as far as theirs.
    const farthest: number = { female: 36.9, male: 50.8 }[sex];
    const of = (tape: number): ((place: number) => number) => (place) =>
      -layHumanBack(spine, 0, [0, height, 0], { sex, backNeckToWaist: tape, waistHeight: 0 })(place)!;
    const tape: number = AutoMovieGeometryIllinois.root((one) => of(one)(1 - down / height) - farthest, height + 1, height + 40, 1e-6, 60)!;
    // A photographed surface tells a depth to 2 mm.
    assert.deepEqual(stated.flatMap(([below, behind]) => {
      const drawn: number = of(tape)(1 - below / height);
      return Math.abs(drawn - behind) <= 2 ? [] : [`${drawn.toFixed(1)} for ${behind} at ${below}`];
    }), []);
  });

  test("a 367.3 mm back rising 351.5 mm turns at most ten degrees over 35 mm", (): void => {
    const rise: number = 351.5;
    const spine = frameHumanLimb([[0, 0, 0], [0, rise, 0]], [0, 0, 1]);
    const back = layHumanBack(spine, 0, [0, rise, 0], { sex: "female", backNeckToWaist: 367.3, waistHeight: 0 });
    const angle = (y: number): number => AutoMovieGeometryMath.atan2(back((y + 0.5) / rise)! - back((y - 0.5) / rise)!, 1) * 180 / Math.PI;
    for (let y: number = 1; y + 35.5 <= rise; ++y)
      assert.ok(Math.abs(angle(y + 35) - angle(y)) <= 10, `turn over ${y} mm`);
  });

  test("a short back keeps its tape while the hollow opens out at the waist", () => {
    const rise = 220;
    const spine = frameHumanLimb([[0, 0, 0], [0, rise, 0]], [0, 0, 1]);
    const tape = 227;
    const back = layHumanBack(spine, 0, [0, rise, 0], { sex: "female", backNeckToWaist: tape, waistHeight: 0 });
    const line = Array.from({ length: rise + 1 }, (_, y): AutoMovieVector3Tuple => [0, y, back(y / rise)!]);
    assert.ok(Math.abs(lengthOf(line) - tape) <= READ);
    const tilt = (y: number): number => AutoMovieGeometryMath.atan2(line[y + 1]![2] - line[y]![2], 1) * 180 / Math.PI;
    assert.ok(tilt(0) < 0);
    for (let y = 0; y + 35 < rise; ++y) assert.ok(Math.abs(tilt(y + 35) - tilt(y)) <= 10, `turn over ${y} mm`);
  });

  test("stands out farther with a longer tape", (): void => {
    const [near, far]: number[] = [TAPE, TAPE + 10].map((tape) => Math.min(...course(lay(tape)).map(([, , z]) => z)));
    assert.ok(far! < near! - READ, `${far} behind ${near}`);
  });

  test("shares the person's tape by the height between the ends that it has", (): void => {
    // The same person's tape to a waist half as far below cervicale is half as long.
    const [whole, half]: number[][] = [lay(TAPE), lay(TAPE / 2, (WAIST + NAPE[1]) / 2)].map((back) => course(back).map(([, , z]) => z));
    assert.ok(whole!.every((z, i) => Math.abs(z - half![i]!) <= CALLIPER));
  });

  test("stands straight under cervicale down to the hollow where the tape is no longer than that", (): void => {
    const ahead: number[] = course(lay(300)).map(([, , z]) => z - NAPE[2]);
    assert.ok(ahead.every((one, i) => one >= -CALLIPER && (i === 0 || one <= ahead[i - 1]!)));
    // Above the farthest point, 0.56 of the way up.
    assert.ok(ahead.slice(112).every((one) => one <= CALLIPER));
  });

  test("leaves the straight line without a jump as the tape grows", (): void => {
    // Half the mean square of the slope, 4/3 over the upper 0.44 of the height, makes 1.515 times the square of the depth, over that height, of tape.
    const flat: number = lengthOf([...course(lay(300)), NAPE]);
    const deepAt = (more: number): number => Math.max(...course(lay(flat + more)).map(([, , z]) => NAPE[2] - z));
    const first: number = deepAt(0.05);
    assert.ok(first < 5, `${first} behind a tape that is hardly longer`);
    for (const more of [0.2, 0.45, 0.55, 1]) {
      const stated: number = Math.sqrt(first * first + (more - 0.05) * (NAPE[1] - WAIST) / 1.515);
      assert.ok(Math.abs(deepAt(more) - stated) <= CALLIPER, `${deepAt(more)} for ${stated} at ${more}`);
    }
  });

  test("has no place below the waist and none over cervicale", (): void => {
    const back: (place: number) => number | undefined = lay(TAPE);
    assert.deepEqual([(WAIST - 5) / HEIGHT, (NAPE[1] + 5) / HEIGHT].map(back), [undefined, undefined]);
  });

  test("intersects each section plane in closed form with one frame read per place", (): void => {
    let frameReads: number = 0;
    const raw = frameHumanLimb([[0, 0, 0], [0, 250, 15], [0, HEIGHT, 0]], [0, 0, 1]);
    const counted = Object.assign((place: number) => {
      ++frameReads;
      return raw(place);
    }, {
      ahead: (point: AutoMovieVector3Tuple, place: number): number => {
        ++frameReads;
        return raw.ahead(point, place);
      },
    });
    const back = layHumanBack(counted, WAIST, NAPE, { sex: "male", backNeckToWaist: TAPE, waistHeight: WAIST });
    frameReads = 0;
    const samples: number[] = [0.5, 0.75, 1.25, 1.75].map((place) => back(place)!);
    // Closed-form quadratic intersection calls frame(place) once per queried place (4 reads), vs Illinois root (20+ reads).
    assert.equal(frameReads, 4);
    assert.ok(samples.every((z) => z < 0 && z > -200), `${samples.join(", ")}`);
  });
});
