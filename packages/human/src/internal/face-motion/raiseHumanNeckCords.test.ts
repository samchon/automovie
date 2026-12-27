import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { raiseHumanNeckCords } from "./raiseHumanNeckCords";

describe("raiseHumanNeckCords", (): void => {
  const neck: ReturnType<typeof tube> = tube();
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const [right, left]: IAutoMovieMeshMorphTarget[] = raiseHumanNeckCords(neck, notes);

  test("lifts the skin of each side outward by a few millimetres and no more", (): void => {
    assert.deepEqual([right!.name, left!.name], ["neckTensionRight", "neckTensionLeft"]);
    assert.deepEqual(notes, []);
    for (const [target, side] of [[right!, 1], [left!, -1]] as const) {
      const heights: number[] = Array.from(target.indices!, (v: number, n: number): number => {
        const shift: number[] = [0, 1, 2].map((k: number): number => target.positions[3 * n + k]!);
        assert.ok(shift.reduce((sum: number, x: number, k: number): number => sum + x * neck.normals[3 * v + k]!, 0) > 0);
        return AutoMovieGeometryMath.hypot(shift[0]!, shift[1]!, shift[2]!);
      });
      const highest: number = Math.max(...heights);
      assert.ok(highest > 0.0015 && highest < 0.0071, `${highest}`);
      const mean: number = Array.from(target.indices!).reduce((sum: number, v: number, n: number): number =>
        sum + heights[n]! * neck.positions[3 * v + 2]!, 0);
      assert.ok(side * mean > 0);
    }
  });

  test("mirrors one side in the other", (): void => {
    assert.equal(right!.indices!.length, left!.indices!.length);
    const total = ({ positions }: IAutoMovieMeshMorphTarget): number[] => [0, 1, 2].map((k: number): number =>
      Array.from(positions).reduce((sum: number, x: number, i: number): number => (i % 3 === k ? sum + x : sum), 0));
    const [[x, y, z], [a, b, c]] = [total(right!), total(left!)] as [number[], number[]];
    for (const gap of [x! - a!, y! - b!, z! + c!]) assert.ok(Math.abs(gap) < 1e-9);
  });

  test("raises a neck a tenth as large by a tenth", (): void => {
    const small: IAutoMovieMeshMorphTarget = raiseHumanNeckCords(tube(0.1), [])[0]!;
    assert.deepEqual(small.indices, right!.indices);
    Array.from(small.positions).forEach((x: number, i: number): void => {
      assert.ok(Math.abs(10 * x - right!.positions[i]!) < 1e-9);
    });
  });

  test("leaves skin that is not on the outside, and hides the cords under a thick neck", (): void => {
    for (const { indices } of raiseHumanNeckCords({ ...neck, outer: (v: number): boolean => v % 2 === 0 }, []))
      assert.ok(Array.from(indices!).every((v: number): boolean => v % 2 === 0));
    for (const { indices } of raiseHumanNeckCords(tube(1, 140), [])) assert.equal(indices!.length, 0);
  });

  test("names a neck without the joints of its collar bones and leaves it still", (): void => {
    const told: IAutoMovieConstructionDiagnostic[] = [];
    const joints: Map<string, AutoMovieVector3Tuple> = new Map(neck.joints);
    joints.delete("leftShoulder");
    assert.deepEqual(raiseHumanNeckCords({ ...neck, joints }, told).map(({ name }): string => name), ["neckTensionRight"]);
    assert.deepEqual(told.map(({ node }): string => node), ["neckTensionLeft"]);
  });
});

/** A round neck of points three millimetres apart under the face of the tube, millimetres before the scale. */
function tube(scale: number = 1, radius: number = 58): Parameters<typeof raiseHumanNeckCords>[0] & { readonly normals: number[] } {
  const positions: number[] = [];
  const normals: number[] = [];
  const metres = (point: readonly number[]): AutoMovieVector3Tuple =>
    point.map((x: number): number => (x * scale) / 1000) as [number, number, number];
  const circle = Array.from({ length: 120 }, (_, n) => {
    const turn: number = ((n + 0.5) * Math.PI) / 60;
    return [AutoMovieGeometryMath.cos(turn), AutoMovieGeometryMath.sin(turn)] as const;
  });
  for (let y: number = 1350; y <= 1550; y += 3)
    for (const [x, z] of circle) {
      positions.push(...metres([radius * x, y, radius * z]));
      normals.push(x, 0, z);
    }
  return {
    positions,
    normals,
    stations: createHumanSkinTubeFace(scale).faceLandmarks,
    joints: new Map(([
      ["head", [0, 1550, 0]],
      ["neck", [0, 1400, 0]],
      ["rightShoulder", [40, 1360, 25]],
      ["leftShoulder", [40, 1360, -25]],
      ["rightUpperArm", [0, 1340, 150]],
      ["leftUpperArm", [0, 1340, -150]],
    ] as const).map(([name, at]): [string, AutoMovieVector3Tuple] => [name, metres(at)])),
    outer: (): boolean => true,
    accuracy: scale * HUMAN_SKIN_ACCURACY,
  };
}
