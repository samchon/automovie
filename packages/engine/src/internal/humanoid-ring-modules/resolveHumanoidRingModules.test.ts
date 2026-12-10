import assert from "node:assert/strict";
import type { IAutoMovieResolveHumanoidRingModules } from "@automovie/interface";
import { test } from "vitest";

import { resolveHumanoidRingModules } from "./resolveHumanoidRingModules";

type Bone = IAutoMovieResolveHumanoidRingModules.IBone;
type Ring = IAutoMovieResolveHumanoidRingModules.IRing;
type Module = IAutoMovieResolveHumanoidRingModules.IModule;

/**
 * Check the authored section shape and the two sides of each limb hinge.
 *
 * @evidence contracts/development/testing.md#independent-expectations The literal hinge coordinates carry one forty-five degree bevel from each side. A separate thigh span gives the inner crotch distance.
 */
test("rounds the silhouette from neck to hips and keeps the limb pivots", (): void => {
  const bones: Bone[] = [
    bone("hips", null, [0, 0.96, 0], 0.13),
    bone("spine", "hips", [0, 1.08, 0], 0.1),
    bone("chest", "spine", [0, 1.21, 0], 0.12),
    bone("neck", "chest", [-0.06, 1.42, 0], 0.05),
    bone("head", "neck", [0, 1.52, 0], 0.087, [0.02, 1.72, 0]),
    bone("jaw", "head", [0, 1.5, 0], 0.01, [0.09, 1.47, 0]),
  ];
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const arm: string = `${side}UpperArm`;
    const radius: string = `${side}LowerArm`;
    const hand: string = `${side}Hand`;
    const thigh: string = `${side}UpperLeg`;
    const shin: string = `${side}LowerLeg`;
    const ankle: string = `${side}Subtalar`;
    const midfoot: string = `${side}Midfoot`;
    bones.push(
      bone(arm, "chest", [0, 1.37, sign * 0.19], 0.05),
      bone(radius, arm, [0, 1.37, sign * 0.46], 0.04),
      bone(hand, radius, [0, 1.37, sign * 0.69], 0.03),
      bone(thigh, "hips", [0, 0.93, sign * 0.12], 0.085),
      bone(shin, thigh, [0, 0.5, sign * 0.12], 0.055),
      bone(ankle, shin, [0, 0.09, sign * 0.12], 0.035),
      bone(midfoot, ankle, [0.095, 0.05, sign * 0.12], 0.03),
      bone(`${side}HalluxProximal`, midfoot, [0.16, 0.05, sign * 0.11], 0.012, [0.19, 0.05, sign * 0.11]),
      ...["Index", "Middle", "Ring", "Little"].map(
        (digit: string, index: number): Bone =>
          bone(`${side}${digit}Proximal`, hand, [0.012 - 0.008 * index, 1.37, sign * 0.75], 0.01, [0.012 - 0.008 * index, 1.37, sign * 0.8]),
      ),
    );
  }
  const modules: readonly IAutoMovieResolveHumanoidRingModules.IModule[] =
    resolveHumanoidRingModules(bones);
  function rings(name: string): Ring[] {
    return modules.find((module: Module): boolean => module.bone === name)!.rings;
  }

  const neck: Ring[] = rings("neck");
  const chest: Ring[] = rings("chest");
  near(neck[0]!.centre.x + neck[0]!.depth, neck[1]!.centre.x + neck[1]!.depth);
  assert.ok(neck[0]!.centre.x > -0.02);
  assert.deepEqual(chest.at(-1), neck[0]);
  assert.equal(chest.length, 4);
  assert.ok(chest[2]!.breadth > (chest[1]!.breadth + chest[3]!.breadth) / 2);

  const skull: Ring[] = rings("head");
  assert.equal(skull.length, 3);
  near(skull[1]!.centre.x + skull[1]!.depth, 0.10156521739130435);
  assert.ok(skull[1]!.centre.x - skull[1]!.depth < -0.092);
  assert.ok(skull[2]!.depth < skull[1]!.depth);
  assert.deepEqual(modules.find((module: Module): boolean => module.bone === "head")!.pole, { x: 0.02, y: 1.72, z: 0 });
  near(rings("hips")[0]!.breadth, 0.035);
  near(rings("hips")[0]!.depth, 0.085);

  const upper: Ring[] = rings("leftUpperArm");
  const forearm: Ring[] = rings("leftLowerArm");
  const palm: Ring[] = rings("leftHand");
  assert.equal(upper.length, 4);
  assert.ok(upper[0]!.breadth > upper[1]!.breadth && upper[1]!.breadth > upper[2]!.breadth);
  assert.deepEqual(upper[2]!.centre, forearm[1]!.centre);
  assert.deepEqual(forearm[3]!.centre, palm[1]!.centre);
  near(upper[3]!.centre.z, 0.4882842712474619);
  near(forearm[0]!.centre.z, 0.4317157287525381);
  near(upper[3]!.breadth, 0.0282842712474619);
  near(forearm[0]!.breadth, 0.0282842712474619);

  const thigh: Ring[] = rings("leftUpperLeg");
  const shin: Ring[] = rings("leftLowerLeg");
  assert.deepEqual(thigh[2]!.centre, shin[1]!.centre);
  near(thigh[3]!.centre.y, 0.4611091270347399);
  near(shin[0]!.centre.y, 0.5388908729652601);
  near(shin[2]!.centre.y, 0.355475);
  for (const module of modules)
    for (const ring of module.rings)
      assert.equal(ring.points.length, 8, module.bone);
});

/** Compare exact analytic geometry within binary64 roundoff. */
function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} versus ${expected}`);
}

/** A synthetic bind segment in metres. */
function bone(
  id: string,
  parent: string | null,
  position: readonly [number, number, number],
  radius: number,
  tip: readonly [number, number, number] | null = null,
): Bone {
  return { bone: id, parent, position, radius, tip };
}
