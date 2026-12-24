import type { IAutoMovieStagingCoupling, IAutoMovieStagingCouplingMember } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMirroredMember } from "./IMirroredMember";
import { mirrorTie } from "./mirrorTie";

type Tie = IAutoMovieStagingCoupling["tie"];
type Member = IAutoMovieStagingCouplingMember;

const named = (of: string): Member => ({ type: "coordinate", coordinate: { body: "one", of } });

/** Images with factors and offsets, and the same ones back. */
const FORTH: Readonly<Record<string, readonly [string, number, number]>> = { knee: ["other-knee", -1, 12], pedal: ["pedal", 1, 180], tilt: ["tilt", -1, 5] };
const BACK: Readonly<Record<string, readonly [string, number, number]>> = { "other-knee": ["knee", -1, 12], pedal: ["pedal", 1, -180], tilt: ["tilt", -1, 5] };
const through = (images: typeof FORTH) => (member: Member): IMirroredMember<Member> => {
  assert.ok(member.type === "coordinate");
  const [of, factor, offset] = images[member.coordinate.of]!;
  return { member: named(of), factor, offset };
};

/** The value of rows that repeat or end. */
function readRows(rows: readonly (readonly [number, number])[], repeats: boolean, at: number): number {
  const [[from, low], [to, high]] = [rows[0]!, rows.at(-1)!];
  const rounds: number = repeats ? Math.floor((at - from) / (to - from)) : 0;
  const place: number = Math.min(to, Math.max(from, at - rounds * (to - from)));
  const next: number = Math.max(1, rows.findIndex(([one]) => one >= place));
  const [[a, x], [b, y]] = [rows[next - 1]!, rows[next]!];
  return x + ((y - x) * (place - a)) / (b - a) + rounds * (high - low);
}

/** The slack of a tie where its members have some values. */
function slackOf(tie: Tie, values: Readonly<Record<string, number>>): number {
  const valueOf = (member: Member): number => values[member.type === "coordinate" ? member.coordinate.of : ""]!;
  if (tie.type === "table")
    return valueOf(tie.follower) - readRows(tie.rows.map((row) => [row.leader, row.follower]), tie.repeats === true, valueOf(tie.leader));
  return tie.terms.reduce((sum, { coordinate, factor, table, times }) => sum + factor * (times === undefined ? 1 : valueOf(times)) * (table === undefined
    ? valueOf(coordinate)
    : readRows(table.rows.map(({ at, value }) => [at, value]), table.repeats === true, valueOf(coordinate))), 0);
}

const imaged = (values: Readonly<Record<string, number>>): Readonly<Record<string, number>> =>
  Object.fromEntries(Object.entries(values).map(([name, value]) => {
    const [of, factor, offset] = FORTH[name]!;
    return [of, factor * value + offset];
  }));

const PLACES = [{ knee: 0, pedal: 0, tilt: 0 }, { knee: 35, pedal: 100, tilt: -8 }, { knee: 80, pedal: -470, tilt: 21 }] as const;

describe("The image of a tie", (): void => {
  test("a sum has the same slack at the image of every place", (): void => {
    const sum: Tie = {
      type: "sum", range: { least: -3, most: 40 }, holds: named("knee"), oneWay: { toward: "greater", pitch: 4 },
      while: [{ coordinate: named("tilt"), range: { least: -10, most: 30 } }],
      terms: [
        { coordinate: named("knee"), factor: 0.5 },
        { coordinate: named("tilt"), factor: 2, times: named("knee") },
        { coordinate: named("pedal"), factor: -1, times: named("tilt"), table: { repeats: true, rows: [{ at: 0, value: 0 }, { at: 90, value: 2 }, { at: 360, value: 1 }] } },
      ],
    };
    const image: Tie = mirrorTie(sum, through(FORTH));
    for (const values of PLACES) assert.ok(Math.abs(slackOf(image, imaged(values)) - slackOf(sum, values)) < 1e-9);
    assert.ok(image.type === "sum");
    assert.deepEqual([image.range, image.oneWay, image.holds], [sum.range, sum.oneWay, named("other-knee")]);
    assert.deepEqual(image.while, [{ coordinate: named("tilt"), range: { least: -25, most: 15 } }]);
  });

  test("a table leads the image of its follower, and is caught on the other side", (): void => {
    const table: Tie = {
      type: "table", leader: named("pedal"), follower: named("knee"), repeats: true, oneWay: { toward: "smaller", pitch: 6 },
      rows: [{ leader: 0, follower: 20 }, { leader: 120, follower: 95 }, { leader: 360, follower: 20 }],
    };
    const image: Tie = mirrorTie(table, through(FORTH));
    for (const values of PLACES) assert.ok(Math.abs(slackOf(image, imaged(values)) + slackOf(table, values)) < 1e-9);
    assert.deepEqual(image.oneWay, { toward: "greater", pitch: 6 });
    assert.deepEqual(mirrorTie(image, through(BACK)), table);
  });
});
