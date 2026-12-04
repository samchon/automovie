import {
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineSwingTwistRange,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_kinematics_swing_twist_chart(): void {
  function gated(b: AutoMovieHumanoidBone): boolean {
    const c: IAutoMovieJointConstraint | null | undefined =
      AutoMovieEngineDefaultHumanoidRom[b];
    return (
      c !== undefined &&
      c !== null &&
      c.swingTwist !== undefined &&
      c.swingTwist !== null
    );
  }
  const candidates: AutoMovieHumanoidBone[] = [
    "leftUpperArm",
    "leftUpperLeg",
    "rightUpperArm",
    "rightUpperLeg",
  ];
  const bone: AutoMovieHumanoidBone = candidates.find(gated)!;
  const range: IAutoMovieJointConstraint =
    AutoMovieEngineDefaultHumanoidRom[bone]!;
  const T: number =
    (range.swingTwist!.twist.min + range.swingTwist!.twist.max) / 2;
  function same(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): boolean {
    return Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w) >= 1 - 1e-12;
  }

  // 1.
  assert.deepEqual(
    AutoMovieEngineSwingTwistRange.of(bone),
    {
    axes: AutoMovieEngineHumanoidJointAxes[bone]!,
    frame: AutoMovieEngineHumanoidRestFrame[bone],
},
    "of",
  );
  assert.deepEqual(AutoMovieEngineSwingTwistRange.fromAxes(bone, undefined), undefined, "no axes");
  const joint = AutoMovieEngineSwingTwistRange.humanoid(bone, range)!;
  assert.ok(AutoMovieEngineSwingTwistRange.humanoid(bone, range) === joint, "shared");

  const radius = AutoMovieEngineSwingTwistRange.prepareRadius(joint);
  const placed = AutoMovieEngineSwingTwistRange.preparePlaced(joint);
  const chart = AutoMovieEngineSwingTwistRange.prepareChart(range, joint);
  const project = AutoMovieEngineSwingTwistRange.prepareProject(range, joint);
  const overshoot = AutoMovieEngineSwingTwistRange.prepareOvershoot(
    range,
    joint,
  );

  // 2.
  const table: Float64Array = joint.region.table;
  const step: number = 360 / table.length;
  assert.deepEqual(radius(0), table[0], "ray");
  const k: number = Array.from(table).findIndex(
    (r: number, i: number): boolean =>
      Math.abs(r - table[(i + 1) % table.length]!) > 1e-6,
  );
  assert.ok(
    k >= 0 &&
    Math.abs(radius((k + 0.5) * step) -
        (table[k]! + table[(k + 1) % table.length]!) / 2) <= 1e-9,
    "between",
  );

  // 3.
  const inside: IAutoMovieQuaternion = placed({ x: 0.3, y: 0.2, twist: T });
  const back = chart(inside);
  assert.ok(
    Math.abs(back.x - 0.3) <= 1e-9 &&
    Math.abs(back.y - 0.2) <= 1e-9 &&
    Math.abs(back.twist - T) <= 1e-9,
    "round trip",
  );
  assert.ok(overshoot(inside) <= 1e-9, "inside");
  assert.ok(same(project(inside), inside), "kept");

  // 4.
  const outside: IAutoMovieQuaternion = placed({ x: 1.2, y: 0, twist: T });
  assert.ok(overshoot(outside) > 1, "outside");
  assert.ok(overshoot(project(outside)) <= 1e-9, "projected");

  const { min, max } = range.swingTwist!.twist;
  for (const [label, twist, past, bound] of [
    ["above", max + 10, 10, max],
    ["below", min - 7, 7, min],
  ] satisfies [string, number, number, number][]) {
    const twisted: IAutoMovieQuaternion = placed({ x: 0.3, y: 0.2, twist });
    const kept = chart(project(twisted));
    assert.ok(
      Math.abs(overshoot(twisted) - past) <= 1e-6 &&
    Math.abs(kept.twist - bound) <= 1e-6 &&
    Math.abs(kept.x - 0.3) <= 1e-6,
      `twist ${label}`,
    );
  }

  // 5.
  const other: IAutoMovieQuaternion = placed({ x: -0.4, y: 0.1, twist: T + 5 });
  const blend = AutoMovieEngineSwingTwistRange.prepareBlend(range, joint)(
    inside,
    other,
  );
  assert.ok(
    same(blend(0), inside) &&
    same(blend(1), other),
    "ends",
  );
  const middle = chart(blend(0.5));
  assert.ok(
    Math.abs(middle.x + 0.05) <= 1e-9 &&
    Math.abs(middle.y - 0.15) <= 1e-9 &&
    Math.abs(middle.twist - (T + 2.5)) <= 1e-9,
    "midpoint",
  );
}
