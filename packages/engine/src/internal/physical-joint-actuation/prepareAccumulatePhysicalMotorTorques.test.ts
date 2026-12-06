import type {
  IAutoMoviePhysicalProfile,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { PhysicalPointFixtures } from "../../../../../tooling/test-runner/src/support/engine/PhysicalPointFixtures";
import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAccumulatePhysicalMotorTorques } from "./prepareAccumulatePhysicalMotorTorques";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const CHAIN: readonly string[] = ["carrier", "source"];

describe("prepareAccumulatePhysicalMotorTorques", () => {
  it("gives a contact point columns only on its carrier's ancestor path", () => {
    check(IDENTITY, ZERO, IDENTITY, "z");
  });

  it("keeps the local moments in a moved, turned world and a turned joint frame", () => {
    const diagonal = Math.sqrt(1 / 3);
    check(axisAngle({ x: diagonal, y: diagonal, z: diagonal }, 40), { x: 2, y: -3, z: 1 }, axisAngle({ x: 1, y: 0, z: 0 }, 90), "y");
  });
});

function check(rotation: IAutoMovieQuaternion, translation: IAutoMovieVector3, frame: IAutoMovieQuaternion, axis: "y" | "z"): void {
  const profile: IAutoMoviePhysicalProfile = PhysicalPointFixtures.profile();
  const [proximal, distal] = profile.joints;
  distal!.axes = [{ ...proximal!.axes[0]!, channel: "source.turn", minimum: -Math.PI / 2 }];
  for (const joint of [proximal!, distal!]) {
    joint.parentFrame.rotation = frame;
    joint.childFrame.rotation = frame;
    joint.axes[0]!.axis = axis;
  }
  const world = new AutoMovieEngineXpbdWorld(ZERO);
  const segments = profile.segments.map((segment) => {
    const body = world.createBody(true, {
      position: add(translation, rotate(rotation, segment.neutral.position)),
      rotation,
    });
    body.setMass(segment.mass, segment.centerOfMass, segment.inertia, segment.inertiaRotation);
    return body;
  });
  const force = rotate(rotation, { x: 0, y: 1, z: 0 });
  for (const carrier of CHAIN) {
    const onProximal = carrier === "carrier";
    const accumulate = prepareAccumulatePhysicalMotorTorques({ profile, chain: CHAIN, carrier });
    // A unit force along +Y at x = 0.5 (proximal carrier) or 1.5 (distal)
    // has lever arm 0.5 or 1.5 about the first hinge at x = 0 and 0.5
    // about the second hinge at x = 1.
    const lever = onProximal ? 0.5 : 1.5;
    const point = add(translation, rotate(rotation, { x: lever, y: 1, z: 0 }));
    const torques: (IAutoMovieVector3 | undefined)[] = [];
    for (const reverse of [false, true]) {
      const sign = reverse ? -1 : 1;
      const [first, second] = accumulate({ segments, point, force, torque: ZERO, reverse, torques });
      vector(first!, { ...ZERO, [axis]: sign * lever });
      if (onProximal) assert.equal(second, undefined);
      else vector(second!, { ...ZERO, [axis]: sign * 0.5 });
      assert.equal(torques.length, 0);
    }
  }
}

function axisAngle(axis: IAutoMovieVector3, degrees: number): IAutoMovieQuaternion {
  const length = Math.hypot(axis.x, axis.y, axis.z);
  const half = (degrees * Math.PI) / 360;
  const s = Math.sin(half) / length;
  return { x: axis.x * s, y: axis.y * s, z: axis.z * s, w: Math.cos(half) };
}

function rotate(q: IAutoMovieQuaternion, v: IAutoMovieVector3): IAutoMovieVector3 {
  const t = { x: 2 * (q.y * v.z - q.z * v.y), y: 2 * (q.z * v.x - q.x * v.z), z: 2 * (q.x * v.y - q.y * v.x) };
  return {
    x: v.x + q.w * t.x + (q.y * t.z - q.z * t.y),
    y: v.y + q.w * t.y + (q.z * t.x - q.x * t.z),
    z: v.z + q.w * t.z + (q.x * t.y - q.y * t.x),
  };
}

function add(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function vector(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const key of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[key] - expected[key]) <= 1e-9, `${key}: ${actual[key]} vs ${expected[key]}`);
}
