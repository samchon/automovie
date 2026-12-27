import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMeshRayQueryOperations } from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { poseFaceMark } from "../test/polygon/poseFaceMark";
import type { IFaceFrame } from "./IFaceFrame";
import { figureFace } from "./figureFace";

type Pose = Readonly<Record<string, number>>;

/** Acts that carry each mark over the facets of a head, whole and halfway. */
const ACTS: readonly Pose[] = [
  {}, { eyeWideLeft: 1, eyeWideRight: 1 }, { eyeBlinkLeft: 1, eyeBlinkRight: 1 },
  ...[1, 0.5].flatMap((share): readonly Pose[] => [
    { "leftEye.twist": 45 * share, "rightEye.twist": 45 * share, "leftEye.flexion": 45 * share, "rightEye.flexion": 45 * share },
    { "leftEye.twist": -45 * share, "rightEye.twist": -45 * share, "leftEye.flexion": -45 * share, "rightEye.flexion": -45 * share },
    { browInnerUp: share, browOuterUpLeft: share, browOuterUpRight: share }, { browDownLeft: share, browDownRight: share },
    { mouthSmileLeft: share, mouthSmileRight: share, jawOpen: share }, { mouthFrownLeft: share, mouthFrownRight: share },
    { mouthStretchLeft: share, mouthStretchRight: share, jawLeft: share }, { jawOpen: share, jawRight: share },
  ]),
];

describe("figureFace on the drawn heads of people", (): void => {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  afterAll(() => compiler.close());

  /** The drawn head, whose facets share no corners, its hair and the eyes in the frame of the link. */
  function headOf(name: keyof typeof HUMAN_TEST_PEOPLE): { head: IAutoMovieMesh; hair: IAutoMovieMesh; eyes: IFaceFrame["eyes"] } {
    const model = compiler.model.product(
      { type: "human", id: name, parameters: HUMAN_TEST_PEOPLE[name].params },
      { type: "polygon", hair: { color: "#201510", style: "bun" } },
    );
    assert.ok(model.success, name);
    const meshOf = (id: string): IAutoMovieMesh => {
      const { geometry, attachedBone } = model.value.parts.find((part) => part.id === id)!;
      assert.ok(geometry.type === "mesh" && attachedBone === "head");
      return geometry.mesh;
    };
    const eyeOf = (id: string): IAutoMovieVector3 => {
      const { parent, frame } = model.value.rig!.rig.joints!.find(({ child }) => child === id)!;
      assert.equal(parent, "head");
      return frame.position;
    };
    return { head: meshOf("head"), hair: meshOf("hair"), eyes: { left: eyeOf("leftEye"), right: eyeOf("rightEye") } };
  }

  test.each(Object.keys(HUMAN_TEST_PEOPLE) as (keyof typeof HUMAN_TEST_PEOPLE)[])("every mark of %s shows in front of the head and the hair, whatever the face does", (name): void => {
    const { head, hair, eyes } = headOf(name);
    const { parts } = figureFace(head, eyes);
    assert.equal(parts.length, 8);
    const casters = [head, hair].map((mesh) => AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster(mesh));
    const hidden: string[] = [];
    for (const { id, geometry } of parts as readonly IAutoMovieModelPart[]) {
      assert.ok(geometry.type === "mesh");
      // The nose stands in the head and no weight moves it.
      if (id === "face.nose") continue;
      const { mesh } = geometry;
      const face: number = mesh.positions.length / 6;
      for (const act of ACTS) {
        const points: readonly IAutoMovieVector3[] = poseFaceMark(mesh, act);
        for (let i: number = 0; i < mesh.indices!.length; i += 3) {
          const corners: readonly number[] = [0, 1, 2].map((k) => mesh.indices![i + k]!);
          // The points of the face come before those of the back.
          if (corners.some((corner) => corner >= face)) continue;
          const [a, b, c] = corners.map((corner) => points[corner]!);
          for (const [u, v, w] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1 / 3, 1 / 3, 1 / 3], [0.5, 0.5, 0]] as const) {
            const [x, y, z] = (["x", "y", "z"] as const).map((axis) => u * a![axis] + v * b![axis] + w * c![axis]);
            for (const [what, caster] of casters.entries()) {
              const travel: number | null = caster.nearest([x!, y!, 1], [0, 0, -1], 2);
              const over: number = travel === null ? Infinity : z! - (1 - travel);
              if (over <= 0) hidden.push(`${id} ${JSON.stringify(act)} under the ${["head", "hair"][what]} at ${x!.toFixed(4)}, ${y!.toFixed(4)}: ${(over * 1000).toFixed(2)} mm`);
            }
          }
        }
      }
    }
    assert.equal(hidden.length, 0, `${hidden.length}: ${hidden.slice(0, 8).join("; ")}`);
  });

  test.each(Object.keys(HUMAN_TEST_PEOPLE) as (keyof typeof HUMAN_TEST_PEOPLE)[])("the face of %s is in order from the brows to the mouth", (name): void => {
    const { head, eyes } = headOf(name);
    const { parts } = figureFace(head, eyes);
    const range = (id: string): readonly [least: number, most: number] => {
      const { geometry } = parts.find((part) => part.id === `face.${id}`)!;
      assert.ok(geometry.type === "mesh");
      const heights: readonly number[] = poseFaceMark(geometry.mesh).map(({ y }) => y);
      return [Math.min(...heights), Math.max(...heights)];
    };
    for (const side of ["left", "right"]) {
      assert.ok(range(`brow.${side}`)[0] > range(`eye.${side}`)[1], side);
      assert.ok(range(`eye.${side}`)[0] > range("mouth")[1], side);
    }
    const [low, high] = range("nose");
    assert.ok((low + high) / 2 < range("eye.left")[1] && low > range("mouth")[1]);
  });
});
