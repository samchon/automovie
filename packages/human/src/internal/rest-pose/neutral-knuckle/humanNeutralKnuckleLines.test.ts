import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple, IAutoMovieHumanChainRings, IAutoMovieHumanJointCentres, IAutoMovieHumanNeutralBody } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanNeutralTurnBody } from "../neutral-turn/humanNeutralTurnBody";
import { humanNeutralKnuckleLines } from "./humanNeutralKnuckleLines";

const TOLERANCE: number = 1e-12;
const IDENTITY: AutoMovieQuaternionTuple = [0, 0, 0, 1];
const DOWN: AutoMovieVector3Tuple = [0, -1, 0];

/** Knuckles 20 mm apart across +z, radial (index) first. */
const KNUCKLES: readonly (readonly [string, number])[] = [
  ["Index", 30],
  ["Middle", 10],
  ["Ring", -10],
  ["Little", -30],
];

describe("humanNeutralKnuckleLines", () => {
  const body: IAutoMovieHumanNeutralBody = humanNeutralTurnBody([
    joint("leftHand", [0, 800, 10]),
    ...KNUCKLES.map(([name, z]: readonly [string, number]): IAutoMovieHumanJointCentres.IJoint => joint(`left${name}Proximal`, [0, 700, z])),
  ]);

  test("runs every finger along the arm without all four fingers' skin", () => {
    const lines: Map<string, AutoMovieVector3Tuple> = humanNeutralKnuckleLines(body, fingers(12).slice(1), "left", IDENTITY, DOWN);
    assert.deepEqual([...lines.keys()], ["Index", "Middle", "Ring", "Little"]);
    for (const line of lines.values()) assert.deepEqual(line, DOWN);
  });

  test("runs every finger along the arm when neighbouring fingers clear each other", () => {
    // Radius 8 twice is under the 20 mm gap.
    for (const line of humanNeutralKnuckleLines(body, fingers(8), "left", IDENTITY, DOWN).values()) near(line, DOWN);
  });

  test("parts each neighbouring pair by the least angle that clears their shafts, the middle finger kept", () => {
    // Radius 12 twice overlaps the 20 mm gap by 4 mm; the nearest shaft ring, 10 mm out, parts them
    // by asin(4 / 10). The index turns radially, the ring and little fingers ulnarly in sum.
    const lines: Map<string, AutoMovieVector3Tuple> = humanNeutralKnuckleLines(body, fingers(12), "left", IDENTITY, DOWN);
    const a: number = Math.asin(0.4);
    near(get(lines, "Index"), [0, -Math.cos(a), Math.sin(a)]);
    near(get(lines, "Middle"), DOWN);
    near(get(lines, "Ring"), [0, -Math.cos(a), -Math.sin(a)]);
    near(get(lines, "Little"), [0, -Math.cos(2 * a), -Math.sin(2 * a)]);
  });
});

function joint(bone: string, position: AutoMovieVector3Tuple): IAutoMovieHumanJointCentres.IJoint {
  return { bone, parent: null, position, toward: [position[0], position[1] - 40, position[2]], tip: null, radius: 8 };
}

/** Each finger's skin: round rings of a radius every 10 mm down from its knuckle. */
function fingers(radius: number): IAutoMovieHumanChainRings[] {
  return KNUCKLES.map(([name, z]: readonly [string, number]): IAutoMovieHumanChainRings => {
    const points: number[] = [];
    for (const depth of [0, 10, 20, 30, 40, 50])
      for (let m: number = 0; m < 8; ++m) {
        const phase: number = (2 * Math.PI * m) / 8;
        points.push(radius * Math.cos(phase), 700 - depth, z + radius * Math.sin(phase));
      }
    return { chain: `finger.left.${name.toLowerCase()}`, phases: 8, stations: [0, 1, 2, 3, 4, 5], points };
  });
}

function get<T>(map: ReadonlyMap<string, T>, key: string): T {
  const value: T | undefined = map.get(key);
  assert.ok(value !== undefined, key);
  return value;
}

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? NaN)) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
