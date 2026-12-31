import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import type { IHumanoidSurfaceProfile } from "./IHumanoidSurfaceProfile";
import type { IHumanoidSurfaceSegment } from "./IHumanoidSurfaceSegment";
import { prepareHumanoidSurfaceRayExit } from "./prepareHumanoidSurfaceRayExit";
import { prepareHumanoidSurfaceRayTools } from "./prepareHumanoidSurfaceRayTools";
import { resolveHumanoidSurfaces } from "./resolveHumanoidSurfaces";

const still = { x: 0, y: 0, z: 0, w: 1 };

function box(x: number, y: number, z: number) {
  return {
    id: "box",
    kind: "box" as const,
    material: "skin",
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: still },
    halfExtents: { x, y, z },
  };
}

function buildSymmetricProfile(asymmetricLeftHand: boolean): {
  rest: Map<string, IAutoMovieRigidTransform>;
  profile: IHumanoidSurfaceProfile;
} {
  const rest: Map<string, IAutoMovieRigidTransform> = new Map();
  const segments: IHumanoidSurfaceSegment[] = [];
  const addBone = (bone: string, position: IAutoMovieVector3, half: [number, number, number]): void => {
    const transform: IAutoMovieRigidTransform = { position, rotation: still };
    rest.set(bone, transform);
    segments.push({ bone, neutral: transform, shapes: [box(...half)] });
  };
  addBone("hips", { x: 0, y: 0.95, z: 0 }, [0.16, 0.14, 0.11]);
  addBone("spine", { x: 0, y: 1.08, z: 0 }, [0.14, 0.16, 0.1]);
  addBone("chest", { x: 0, y: 1.28, z: 0 }, [0.16, 0.2, 0.11]);
  addBone("neck", { x: 0, y: 1.48, z: 0 }, [0.06, 0.12, 0.06]);
  addBone("head", { x: 0, y: 1.62, z: 0 }, [0.08, 0.12, 0.1]);
  for (const [side, s] of [["left", 1], ["right", -1]] as const) {
    const bump: number = asymmetricLeftHand && side === "left" ? 0.004 : 0;
    addBone(`${side}Shoulder`, { x: s * 0.12, y: 1.42, z: 0 }, [0.08, 0.07, 0.07]);
    addBone(`${side}UpperArm`, { x: s * 0.22, y: 1.42, z: 0 }, [0.22, 0.06, 0.06]);
    addBone(`${side}LowerArm`, { x: s * 0.48, y: 1.42, z: 0 }, [0.22, 0.05, 0.05]);
    addBone(`${side}Hand`, { x: s * 0.72, y: 1.42, z: 0 }, [0.08 + bump, 0.04 + bump, 0.05]);
    addBone(`${side}UpperLeg`, { x: s * 0.09, y: 0.9, z: 0 }, [0.09, 0.35, 0.09]);
    addBone(`${side}LowerLeg`, { x: s * 0.09, y: 0.5, z: 0 }, [0.08, 0.35, 0.08]);
    addBone(`${side}Foot`, { x: s * 0.09, y: 0.08, z: 0.04 }, [0.06, 0.06, 0.14]);
    addBone(`${side}Toes`, { x: s * 0.09, y: 0.04, z: 0.16 }, [0.05, 0.03, 0.06]);
    for (const [digit, dz] of [["Thumb", 0.04], ["Index", 0.02], ["Middle", 0], ["Ring", -0.02], ["Little", -0.04]] as const) {
      addBone(`${side}${digit}Proximal`, { x: s * 0.78, y: 1.42, z: dz }, [0.04, 0.02, 0.02]);
      addBone(`${side}${digit}Intermediate`, { x: s * 0.82, y: 1.42, z: dz }, [0.03, 0.015, 0.015]);
      addBone(`${side}${digit}Distal`, { x: s * 0.85, y: 1.42, z: dz }, [0.025 + bump, 0.012, 0.012]);
    }
  }
  return { rest, profile: { segments } };
}

test("symmetric right surface regions mirror the left side with zero right-side raycasts", (): void => {
  const sym = buildSymmetricProfile(false);
  const symTraced: string[] = [];
  const symRegions = resolveHumanoidSurfaces(sym.rest, sym.profile, undefined, (bone) => symTraced.push(bone));
  // Positive control: perturbing every left bone breaks symmetry and forces full tracing of both sides.
  const asym = buildSymmetricProfile(true);
  for (const segment of asym.profile.segments) {
    if (segment.bone.startsWith("left")) {
      const b = segment.shapes[0]!;
      if (b.kind === "box") b.halfExtents = { x: b.halfExtents.x + 0.002, y: b.halfExtents.y, z: b.halfExtents.z };
    }
  }
  const asymTraced: string[] = [];
  const asymRegions = resolveHumanoidSurfaces(asym.rest, asym.profile, undefined, (bone) => asymTraced.push(bone));

  const symRightTraces: number = symTraced.filter((bone) => bone.startsWith("right")).length;
  const asymRightTraces: number = asymTraced.filter((bone) => bone.startsWith("right")).length;
  assert.equal(symRightTraces, 0, `expected 0 right-side raycasts on symmetric body, got ${symRightTraces}`);
  assert.ok(asymRightTraces >= 25, `positive control expected >= 25 right-side raycasts, got ${asymRightTraces}`);
  assert.ok(symTraced.length < asymTraced.length * 0.65, `${symTraced.length} vs ${asymTraced.length}`);

  // Verify every right region in symRegions is an exact mirror of its left twin.
  assert.ok(symRegions.palmLeft !== undefined && symRegions.palmRight !== undefined);
  assert.equal(symRegions.palmRight.bone, HUMAN_JOINT_TABLE.get(symRegions.palmLeft.bone)!.mirror);
  assert.ok(Math.abs(symRegions.palmLeft.point.x + symRegions.palmRight.point.x) < 1e-9);
  assert.ok(Math.abs(symRegions.palmLeft.point.y - symRegions.palmRight.point.y) < 1e-9);
  assert.ok(Math.abs(symRegions.palmLeft.point.z - symRegions.palmRight.point.z) < 1e-9);
  // And on the asymmetric profile, left palm reflects the actual perturbed left hand.
  assert.ok(Math.abs(asymRegions.palmLeft!.point.y - symRegions.palmLeft.point.y) > 0.002);
});

function sphere(x: number, y: number, z: number, radius: number) {
  return { kind: "sphere" as const, id: "test", material: "skin", radius,
    transform: { position: { x, y, z }, rotation: still } };
}

test("closed stations retain signed travel and an admitted graze can beat a forward exit", () => {
  const origin = { x: 0, y: 0, z: 0 };
  const frame = { position: origin, rotation: still };
  const direction = { x: 1, y: 0, z: 0 };
  const read = (...shapes: ReturnType<typeof sphere>[]) => prepareHumanoidSurfaceRayTools(
    new Map([["hips", frame]]), { segments: [{
      bone: "hips", neutral: frame, shapes: shapes.map((shape, i) => ({ ...shape, id: String(i) })),
    }] },
  );
  const back = read(sphere(-1 - 5e-10, 0, 0, 1)).exit("hips", origin, direction);
  assert.equal(back.x, 1 - (1 + 5e-10));
  const near = sphere(2, 1 + 2.5e-10, 0, 1);
  const beyond = sphere(2, 1 + 7.5e-10, 0, 1);
  const exact = sphere(0, 0, 0, 1);
  assert.equal(read(exact, near).exit("hips", origin, direction).x, 2);
  assert.equal(read(exact, beyond).exit("hips", origin, direction).x, 1);
  assert.throws(() => read(beyond).exit("hips", origin, direction), /misses its colliders/u);
  // The first tied shape supplies the normal.
  const equal = sphere(1, 0, 0, 1);
  assert.equal(read(near, equal).surface("hips", origin, direction).normal.y, -1);
  assert.equal(read(equal, near).surface("hips", origin, direction).normal.x, 1);
});

for (const count of [16, 32]) {
  test(`Keep backward line exits from suppressing a forward contact site on ${count} rays`, (): void => {
    const origin = { x: 0, y: 0, z: 0 };
    const frame = { position: origin, rotation: still };
    const direction = { x: 1, y: 0, z: 0 };
    const rest = new Map([["hips", frame], ["spine", frame]]);
    let forward: number = 0;
    let missing: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const rear = sphere(-2 - i, 0, 0, 1);
      const primary = { bone: "hips", neutral: frame, shapes: [rear] };
      const child = { bone: "spine", neutral: frame, shapes: [sphere(0, 0, 0, 0.5)] };
      assert.equal(prepareHumanoidSurfaceRayExit(frame, rear)(origin, direction), -1 - i);
      const both = prepareHumanoidSurfaceRayTools(rest, { segments: [primary, child] });
      const alone = prepareHumanoidSurfaceRayTools(rest, { segments: [primary] });
      if (both.exit("hips", origin, direction).x === 0.5) ++forward;
      try {
        alone.exit("hips", origin, direction);
      } catch (error) {
        assert.match(String(error), /misses its colliders/u);
        ++missing;
      }
      const close = { ...primary, shapes: [sphere(0, 0, 0, 0.25)] };
      const preferred = prepareHumanoidSurfaceRayTools(rest, { segments: [close, child] });
      assert.equal(preferred.exit("hips", origin, direction).x, 0.25);
    }
    const atLimit = prepareHumanoidSurfaceRayTools(rest, {
      segments: [{ bone: "hips", neutral: frame, shapes: [sphere(-1 - 5e-10, 0, 0, 1)] }],
    });
    assert.ok(Math.abs(atLimit.exit("hips", origin, direction).x) <= 1e-9);
    assert.deepEqual([forward, missing], [count, count]);
  });

  test(`Require exact ray dependencies before reusing a mirrored contact site on ${count} palms`, (): void => {
    let direct: number = 0;
    let correct: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const { rest, profile } = buildSymmetricProfile(false);
      const affected: string = i % 2 ? "right" : "left";
      const extra: boolean = i % 4 >= 2;
      const segments: IHumanoidSurfaceSegment[] = [];
      for (const segment of profile.segments) {
        const { bone } = segment;
        const sign: number = bone.startsWith("left") ? 1 : -1;
        if (bone.endsWith("Hand")) {
          const delta: number = extra || bone.startsWith(affected) ? 5e-7 : 0;
          segments.push({ ...segment, shapes: [sphere(sign * 0.03, -0.01, 0.01 + delta, 0.01)] });
        } else if (bone.endsWith("IndexProximal") && extra) {
          if (bone.startsWith(affected)) segments.push({ ...segment, shapes: [sphere(-sign * 0.03, 0, -0.02, 0.01)] });
        } else if (bone.endsWith("Proximal") || bone.endsWith("LowerArm")) {
          segments.push({ ...segment, shapes: [sphere(0, 0, 0, 0.001)] });
        } else segments.push(segment);
      }
      const traced: string[] = [];
      const missing: string[] = [];
      const sites = resolveHumanoidSurfaces(rest, { segments }, (name) => missing.push(name), (bone) => traced.push(bone));
      if (traced.includes("rightHand")) ++direct;
      const left: boolean = (affected === "left") === extra;
      if (sites[left ? "palmLeft" : "palmRight"] &&
          !sites[left ? "palmRight" : "palmLeft"] && missing.includes(left ? "palmRight" : "palmLeft")) ++correct;
    }
    assert.deepEqual([direct, correct], [count, count]);
  });
}

test("Require exact ray dependencies when two adjacent bones tie for the last exit", (): void => {
  const origin = { x: 0, y: 0, z: 0 };
  const frame = { position: origin, rotation: still };
  const names = ["hips", "leftUpperLeg", "rightUpperLeg"];
  const rest = new Map(names.map((bone) => [bone, frame]));
  for (const shift of [0, 0.001, 0]) {
    let ties: number = 0;
    const rays = prepareHumanoidSurfaceRayTools(rest, {
      segments: names.map((bone, i) => ({
        bone, neutral: frame,
        shapes: [i === 0 ? sphere(0, 0, -2, 0.1) : box(0.2, 0.2, 0.2 + (i === 2 ? shift : 0))],
      })),
    }, () => { ++ties; });
    const hit = rays.surface("hips", origin, { x: 0, y: 0, z: 1 });
    assert.equal(hit.point.z, 0.2 + shift);
    assert.equal(ties, shift === 0 ? 1 : 0);
  }
});
