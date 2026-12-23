import { AutoMovieCompiler } from "@automovie/compiler";
import type { AutoMovieVector3Tuple, IAutoMovieHumanInput, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { F_AVERAGE_PARAMETERS } from "../../../executable/F_AVERAGE_PARAMETERS";
import { prepareDrawnHumanInput } from "../../../executable/prepareDrawnHumanInput";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_DRAWN_JOINTS } from "./HUMAN_DRAWN_JOINTS";
import { measureDrawnFoot } from "./measureDrawnFoot";

const location = { file: "standDrawnHuman.test.ts", line: 1, column: 1 };
const person = { type: "human", id: "drawn", location, parameters: F_AVERAGE_PARAMETERS, massKg: 62 } as const;
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());
const human: IAutoMovieHumanInput = prepareDrawnHumanInput(compiler, person);
const joints: typeof HUMAN_DRAWN_JOINTS = HUMAN_DRAWN_JOINTS;
const body: ReturnType<typeof humanBodyAnatomyResolve> = humanBodyAnatomyResolve(F_AVERAGE_PARAMETERS);

/** Rest places of the skeleton that a motion of the person turns, metres. */
function placesOf(input: IAutoMovieHumanInput): Map<string, AutoMovieVector3Tuple> {
  const result = compiler.model.product(input, { type: "humanoid" });
  assert.ok(result.success);
  const places: Map<string, AutoMovieVector3Tuple> = new Map();
  for (const { bone, parent, rest: { translation: { x, y, z } } } of result.value.skeleton.bones) {
    const [a, b, c] = parent === null ? [0, 0, 0] : places.get(parent)!;
    places.set(bone, [a + x, b + y, c + z]);
  }
  return places;
}

describe("the drawn body on its own joints", (): void => {
  test("a motion turns bones of the drawn lengths and not of the measured person", (): void => {
    const lengthOf = (places: ReadonlyMap<string, AutoMovieVector3Tuple>, from: string, to: string): number =>
      Math.hypot(...places.get(from)!.map((x, k): number => x - places.get(to)![k]!) as AutoMovieVector3Tuple);
    const drawn: ReadonlyMap<string, AutoMovieVector3Tuple> = placesOf(human);
    const measured: ReadonlyMap<string, AutoMovieVector3Tuple> = placesOf(person);
    for (const [from, to] of [
      ["leftUpperLeg", "leftLowerLeg"], ["leftLowerLeg", "leftFoot"],
      ["leftUpperArm", "leftLowerArm"], ["leftLowerArm", "leftHand"], ["spine", "chest"],
    ] as const) {
      const length: number =
        Math.hypot(...joints[from]!.map((x, k): number => x - joints[to]![k]!) as AutoMovieVector3Tuple) / 1000;
      assert.ok(Math.abs(lengthOf(drawn, from, to) - length) < 1e-9, `${from} to ${to}`);
    }
    // Straight legs stand no lower than the drawn ones, which are set apart.
    assert.ok(drawn.get("hips")![1] >= joints.hips![1] / 1000);
    assert.ok(drawn.get("hips")![1] - measured.get("hips")![1] > 0.05);
  });

  test("the soles lie on the floor under the drawn ankles", (): void => {
    for (const side of ["Left", "Right"] as const) {
      const [heel, ball, sole]: IAutoMovieVector3[] = (["heel", "ball", "sole"] as const).map((name) => {
        const result = compiler.model.product(human, { type: "humanoidSite", site: `${name}${side}` });
        assert.ok(result.success);
        const { bone, point }: { bone: string; point: IAutoMovieVector3 } = result.value;
        const [x, y, z]: AutoMovieVector3Tuple = placesOf(human).get(bone)!;
        return { x: x + point.x, y: y + point.y, z: z + point.z };
      });
      for (const point of [heel!, ball!, sole!]) assert.ok(Math.abs(point.y) < 1e-9, `${side} ${point.y}`);
      assert.ok(heel!.z < sole!.z && sole!.z < ball!.z);
      assert.equal(Math.sign(ball!.x), side === "Left" ? 1 : -1);
    }
  });

  test("a skin of the person binds to the joints where the drawing has them", (): void => {
    const bound: ReadonlyMap<string, IAutoMovieHumanInput.IObservation> = new Map(human.observations!
      .filter(({ posture }): boolean => posture === "bind").map((row) => [row.joint, row]));
    const turned = human.observations!.filter(({ posture }): boolean => posture === "T");
    assert.deepEqual(turned.map(({ joint }): string => joint), [...bound.keys()]);
    for (const name of ["hips", "leftUpperArm", "leftHand", "leftFoot"] as const) {
      const { frame, center } = bound.get(name)!;
      assert.equal(frame, "forward-up-left-mm");
      const [left, up, forward]: AutoMovieVector3Tuple = joints[name]!;
      assert.ok(Math.hypot(center.x - forward, center.y - up, center.z - left) < 1e-9, name);
    }
  });

  test("the parts weigh the whole person", (): void => {
    const total: number = human.segmentMasses!.reduce((sum, { massKg }): number => sum + massKg, 0);
    assert.ok(Math.abs(total - person.massKg) < 1e-9);
    assert.ok(compiler.model.product(human, { type: "humanSegments" }).success);
  });

  test("a foot has the same calipers wherever the drawing stands", (): void => {
    const foot = measureDrawnFoot(joints, body);
    assert.equal(foot.floor, -joints.leftFoot![1] / 1000);
    // The ball lies at the root of the big toe and is broader than the heel.
    assert.equal(foot.ball.station, (joints.leftHalluxProximal![2] - joints.leftFoot![2]) / 1000);
    assert.ok(foot.heel.station < 0 && foot.heel.breadth < foot.ball.breadth);
    const moved = measureDrawnFoot(
      Object.fromEntries(Object.entries(joints).map(([name, [x, y, z]]) => [name, [x + 40, y, z - 30]])), body);
    for (const part of ["heel", "ball"] as const)
      for (const key of ["station", "middle", "breadth"] as const)
        assert.ok(Math.abs(moved[part][key] - foot[part][key]) < 1e-9, `${part} ${key}`);
  });
});
