import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanCalibrationBone, IAutoMovieHumanJointCentres, IAutoMovieHumanNeutral } from "@automovie/interface";

import { M_AVERAGE } from "../../../../../../tooling/test-runner/src/support/people/M_AVERAGE";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanCanonicalBindOf } from "../../canonical-body/canonical-bind/humanCanonicalBindOf";
import { humanNeutralDerive } from "./humanNeutralDerive";

const TOLERANCE: number = 1e-9;

describe("humanNeutralDerive", () => {
  // A person's bind skeleton; without skin every clearance falls back to its plumb or bind line.
  const joints: IAutoMovieHumanJointCentres.IJoint[] = humanCanonicalBindOf(M_AVERAGE.params).bones.map(
    (b: IAutoMovieHumanCalibrationBone): IAutoMovieHumanJointCentres.IJoint => ({ ...b, radius: 20 }),
  );
  const out: IAutoMovieHumanNeutral.IOutput = humanNeutralDerive([], joints);
  const at: Map<string, IAutoMovieHumanJointCentres.IJoint> = new Map(
    out.joints.map((j: IAutoMovieHumanJointCentres.IJoint): [string, IAutoMovieHumanJointCentres.IJoint] => [j.bone, j]),
  );
  const bind: Map<string, IAutoMovieHumanJointCentres.IJoint> = new Map(
    joints.map((j: IAutoMovieHumanJointCentres.IJoint): [string, IAutoMovieHumanJointCentres.IJoint] => [j.bone, j]),
  );

  test("keeps every bone, in order, and turns each rigidly about its joint", () => {
    assert.deepEqual(
      out.joints.map((j: IAutoMovieHumanJointCentres.IJoint): string => j.bone),
      joints.map((j: IAutoMovieHumanJointCentres.IJoint): string => j.bone),
    );
    assert.deepEqual([...out.turns.keys()], joints.map((j: IAutoMovieHumanJointCentres.IJoint): string => j.bone));
    for (const j of joints) {
      const n: IAutoMovieHumanJointCentres.IJoint = get(at, j.bone);
      near([length(n.position, n.toward)], [length(j.position, j.toward)], j.bone);
      if (j.tip !== null) near([n.tip === null ? NaN : length(n.position, n.tip)], [length(j.position, j.tip)], j.bone);
      if (j.parent !== null)
        near([length(n.position, get(at, j.parent).position)], [length(j.position, get(bind, j.parent).position)], j.bone);
    }
  });

  test("hangs the arms, hands, fingers and legs plumb without skin to clear", () => {
    for (const side of ["left", "right"])
      for (const part of ["UpperArm", "LowerArm", "Hand", "IndexProximal", "MiddleIntermediate", "LittleDistal", "UpperLeg", "LowerLeg"])
        near(direction(get(at, side + part)), [0, -1, 0], side + part);
    for (const bone of ["leftUpperArm", "rightUpperArm", "leftUpperLeg", "rightUpperLeg"]) assert.equal(out.resting.get(bone), 0, bone);
    assert.deepEqual([...out.forearms.keys()], ["leftLowerArm", "rightLowerArm"]);
  });

  test("lays the thumb straight along one line, its joints following", () => {
    for (const side of ["left", "right"]) {
      const line: AutoMovieVector3Tuple = direction(get(at, `${side}ThumbMetacarpal`));
      near(direction(get(at, `${side}ThumbProximal`)), line, side);
      near(direction(get(at, `${side}ThumbDistal`)), line, side);
    }
  });

  test("keeps the ankles' mean height and the trunk's own lean", () => {
    const mean = (m: Map<string, IAutoMovieHumanJointCentres.IJoint>): number => (get(m, "leftFoot").position[1] + get(m, "rightFoot").position[1]) / 2;
    near([mean(at)], [mean(bind)], "ankles");
    for (const bone of ["hips", "spine", "chest"]) near(direction(get(at, bone)), direction(get(bind, bone)), bone);
  });
});

function get<T>(map: ReadonlyMap<string, T>, key: string): T {
  const value: T | undefined = map.get(key);
  assert.ok(value !== undefined, key);
  return value;
}

function length(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return AutoMovieEngineSolidVector.distance(a, b);
}

function direction(j: IAutoMovieHumanJointCentres.IJoint): AutoMovieVector3Tuple {
  const d: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(j.toward, j.position);
  return AutoMovieEngineSolidVector.scale(d, 1 / Math.hypot(...d));
}

function near(actual: readonly number[], expected: readonly number[], label: string): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? NaN)) <= TOLERANCE * Math.max(1, Math.abs((expected[k] ?? NaN))), `${label}: ${actual} vs ${expected}`),
  );
}
