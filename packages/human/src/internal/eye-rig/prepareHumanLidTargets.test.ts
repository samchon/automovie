import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryRigPoseOperations as RigPose,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieMeshMorphTarget } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanBone } from "../skin-rig/IHumanBone";
import type { IHumanChannelMotion } from "../skin-rig/IHumanChannelMotion";
import type { IHumanDerivedSkinRig } from "../skin-rig/IHumanDerivedSkinRig";
import type { IHumanSkinPoser } from "../skin-rig/IHumanSkinPoser";
import { pairHumanSides } from "../skin-rig/pairHumanSides";
import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";
import { prepareHumanTargetShape } from "../skin-rig/prepareHumanTargetShape";
import { stateHumanSkinRig } from "../skin-rig/stateHumanSkinRig";
import { deriveHumanTubeRig } from "../test/skin-rig/deriveHumanTubeRig";
import { HUMAN_LID_RING } from "./HUMAN_LID_RING";
import type { IHumanLidPoint } from "./IHumanLidPoint";
import type { IHumanLidRig } from "./IHumanLidRig";
import { deriveHumanLidRig } from "./deriveHumanLidRig";
import { humanGazeJoints } from "./humanGazeJoints";
import { listHumanLidStops } from "./listHumanLidStops";
import { prepareHumanLidMarginMatcher } from "./prepareHumanLidMarginMatcher";
import { prepareHumanLidTargets } from "./prepareHumanLidTargets";
import { readHumanLidChannels } from "./readHumanLidChannels";

test.each([8, 16])("Test a shared fold correction without losing eyelid closure over %i poses", (count) => {
  const { stations, front } = HUMAN_LID_RING;
  const coordinates: number[] = [];
  const triangles: number[] = [];
  const points = new Map<number, IHumanLidPoint>();
  const radius = 0.012;
  const thickness = 0.001;
  // Two concentric edges form a margin. The globe centre is the origin.
  for (let s = 0; s < stations; ++s) {
    const angle = 2 * Math.PI * (s + 0.5) / stations;
    const ray = V.unit([1, -0.4 * AutoMovieGeometryMath.sin(angle), -0.8 * AutoMovieGeometryMath.cos(angle)])!;
    const a = 2 * s;
    const b = 2 * ((s + 1) % stations);
    triangles.push(a, a + 1, b, b, a + 1, b + 1);
    for (const row of [0, 1]) {
      const gap = 0.0003 + row * thickness;
      points.set(a + row, { rest: V.scale(ray, radius + gap), gap, turn: [0, 0, 0], lift: 0 });
      coordinates.push(0, s, 2 * Math.PI * front * row);
    }
  }
  let visits = 0;
  const match = prepareHumanLidMarginMatcher({ coordinates, owners: ["eyelid.left"] },
    new Proxy(triangles, {
      get(source, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++visits;
        return Reflect.get(source, key);
      },
    }), points);
  assert.equal(visits, triangles.length);
  let calls = 0;
  const pose = (blink: number, squint: number, gaze: number) => {
    const closed = new Map<number, AutoMovieVector3Tuple>();
    for (const [v, { rest: [x, y, z] }] of points) closed.set(v, [x, y * (1 - squint), z]);
    const globe = (z: number) => radius + 0.0004 * (1 + z * gaze);
    const shifts = match(points, closed, (_x, _y, z) => { ++calls; return globe(z); }, blink);
    const met = (v: number) => V.add(closed.get(v)!, shifts.get(v)!);
    for (let s = 0; s < stations / 2; ++s) {
      const a = 2 * s;
      const b = 2 * (stations - s - 1);
      const lining = met(a);
      const skin = met(a + 1);
      const direction = V.unit(lining)!;
      const shift = V.scale(direction, 0.6 * thickness);
      const moved = V.add(lining, shift);
      const separation = V.sub(V.add(skin, shift), moved);
      assert.ok(V.norm(V.sub(separation, V.sub(skin, lining))) < 1e-12);
      assert.ok(Math.abs(V.dot(separation, direction) - thickness) < 1e-12);
      assert.ok(V.norm(moved) > globe(direction[2]));
      // Opposed displacements turn the strip over. A shared displacement
      // alone cannot close the opening between the two margins either.
      const along = V.sub(met(s === 0 ? a + 2 : a - 2), lining);
      const normal = V.cross(along, separation);
      const opposed = V.sub(V.sub(skin, shift), moved);
      assert.ok(V.dot(normal, V.cross(along, opposed)) < 0);
      assert.ok(V.norm(V.sub(closed.get(a)!, closed.get(b)!)) > 0.0001);
      assert.ok(V.norm(V.sub(met(b), lining)) < 1e-9);
      assert.ok(V.norm(V.sub(met(b + 1), skin)) < 1e-9);
    }
    return shifts;
  };
  assert.equal(calls, 0);
  const rest = pose(0.5, 0, 0);
  for (let i = 0; i < count; ++i)
    assert.notDeepEqual(pose(i / (count - 1), 0.5, i % 2 ? 1 : -1), rest);
  assert.deepEqual(pose(0.5, 0, 0), rest);
  assert.equal(calls, (count + 2) * points.size);
  assert.equal(visits, triangles.length);
});

test("Limit eyelid scratch storage and gain validation to the active support — a face at rest wakes none of its driven shapes, while active lid poses wake them", (): void => {
  const rig: IHumanDerivedSkinRig = deriveHumanTubeRig();
  const radius: number = 0.012;
  const upperMargin: number = 12;
  const lowerMargin: number = -25;

  // Non-spherical globe with an anterior corneal bulge so lid rotation over the
  // cornea produces genuine driven lid targets on both eyes.
  const globe: number[] = [];
  for (let i: number = 0; i <= 24; ++i) {
    for (let j: number = 0; j < 24; ++j) {
      const a: number = (i * Math.PI) / 24;
      const b: number = (j * 2 * Math.PI) / 24;
      const cosA: number = AutoMovieGeometryMath.cos(a);
      const bulge: number = cosA > 0.85 ? 0.0018 * ((cosA - 0.85) / 0.15) : 0;
      const r: number = radius + bulge;
      globe.push(
        r * cosA,
        r * AutoMovieGeometryMath.sin(a) * AutoMovieGeometryMath.cos(b),
        r * AutoMovieGeometryMath.sin(a) * AutoMovieGeometryMath.sin(b),
      );
    }
  }

  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const upper: number[] = [];
  const lower: number[] = [];
  const eyes: Parameters<typeof deriveHumanLidRig>[0]["eyes"] = (["leftEye", "rightEye"] as const).map((bone) => {
    const centre: readonly [number, number, number] = rig.jointPositions.get(bone)!;
    const baseVertex: number = positions.length / 3;
    const phiValues: number[] = [];
    for (let phi: number = -55; phi <= 55; phi += 5) {
      if (phi > lowerMargin && phi < upperMargin) continue;
      phiValues.push(phi);
    }
    const thetaValues: number[] = [];
    for (let theta: number = -24; theta <= 24; theta += 6) thetaValues.push(theta);
    const cols: number = thetaValues.length;
    for (const phi of phiValues) {
      const p: number = (phi * Math.PI) / 180;
      const cosP: number = AutoMovieGeometryMath.cos(p);
      const sinP: number = AutoMovieGeometryMath.sin(p);
      for (const theta of thetaValues) {
        const t: number = (theta * Math.PI) / 180;
        const cosT: number = AutoMovieGeometryMath.cos(t);
        const sinT: number = AutoMovieGeometryMath.sin(t);
        const nx: number = cosP * cosT;
        const ny: number = sinP;
        const nz: number = cosP * sinT;
        const r: number = radius + 0.0002;
        positions.push(centre[0] + r * nx, centre[1] + r * ny, centre[2] + r * nz);
        normals.push(nx, ny, nz);
        upper.push(phi >= upperMargin ? 0.9 * Math.max(0, 1 - (phi - upperMargin) / 58) : 0);
        lower.push(phi <= lowerMargin ? 0.9 * Math.max(0, 1 - (lowerMargin - phi) / 45) : 0);
      }
    }
    for (let rIdx: number = 0; rIdx + 1 < phiValues.length; ++rIdx) {
      if (phiValues[rIdx]! <= lowerMargin && phiValues[rIdx + 1]! >= upperMargin) continue;
      for (let cIdx: number = 0; cIdx + 1 < cols; ++cIdx) {
        const a: number = baseVertex + rIdx * cols + cIdx;
        const b: number = a + 1;
        const c: number = a + cols;
        const d: number = c + 1;
        // The faces of one eye are the reflections of the other's.
        indices.push(...(bone === "leftEye" ? [a, b, d, a, d, c] : [a, b, c, b, d, c]));
      }
    }
    return {
      bone,
      rest: rig.skeleton.bones.find((entry: IHumanBone): boolean => entry.bone === bone)!.rest,
      centre,
      globe,
    };
  });

  const lidRig: IHumanLidRig | null = deriveHumanLidRig({
    positions,
    upper: Float64Array.from(upper),
    lower: Float64Array.from(lower),
    eyes,
  });
  assert.ok(lidRig !== null, "expected synthetic bilateral lid rig");
  const skin: IHumanSkinPoser = prepareHumanSkinPoser(stateHumanSkinRig({
    skeleton: { ...rig.skeleton, helpers: lidRig.helpers, floors: [] },
    jointAxes: rig.jointAxes,
    restFrames: rig.restFrames,
    expressionJoints: [...lidRig.expressionJoints, ...humanGazeJoints()],
    channels: [],
  }));

  const palette: string[] = [
    "head",
    ...lidRig.sides.flatMap((side): readonly string[] => [side.upper, side.lower]),
  ];
  const vertexCount: number = positions.length / 3;
  const boneIndices: number[] = new Array<number>(4 * vertexCount).fill(0);
  const weights: number[] = new Array<number>(4 * vertexCount).fill(0);
  for (let v: number = 0; v < vertexCount; ++v) weights[4 * v] = 1;
  lidRig.sides.forEach((side, sideIndex): void => {
    const upperSlot: number = 1 + 2 * sideIndex;
    const lowerSlot: number = upperSlot + 1;
    for (const v of side.vertices) {
      const u: number = upper[v]!;
      const l: number = lower[v]!;
      const base: number = 4 * v;
      boneIndices[base] = 0;
      boneIndices[base + 1] = upperSlot;
      boneIndices[base + 2] = lowerSlot;
      weights[base] = Math.max(0, 1 - u - l);
      weights[base + 1] = u;
      weights[base + 2] = l;
    }
  });

  const custom = deriveHumanLidRig({
    positions, eyes, upper: Float64Array.from(upper), lower: Float64Array.from(lower),
    gains: { eyeBlinkLeft: 0, eyeSquintLeft: 0, eyeWideLeft: 8, eyeWideRight: 2 },
  })!;
  const selected = stateHumanSkinRig({
    skeleton: { ...rig.skeleton, helpers: custom.helpers, floors: [] },
    jointAxes: rig.jointAxes, restFrames: rig.restFrames,
    expressionJoints: [...custom.expressionJoints, ...humanGazeJoints()], channels: [],
  });
  const measured = prepareHumanSkinPoser(selected);
  const keys = prepareHumanLidTargets({
    rig: custom, skin: measured, accuracy: HUMAN_SKIN_ACCURACY, positions,
    palette, boneIndices, weights, carried: [], gaze: humanGazeJoints(),
    shape: AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape({ positions, normals, indices }),
  });
  assert.ok(keys.some(({ name }) => name.startsWith("leftUpperLid_minus")));
  for (const { weight } of keys) for (const { curve } of weight?.factors ?? [])
    assert.ok(curve.points.every(({ source }, i) => !i || source > curve.points[i - 1]!.source));
  for (const side of ["left", "right"] as const) {
    const contact = custom.sides.find(({ eye }) => eye === side + "Eye")!.contact;
    const declared = listHumanLidStops(side, readHumanLidChannels(side, selected.rig), contact);
    assert.deepEqual(declared, listHumanLidStops(side, custom.expressionJoints, contact));
    assert.equal(declared.find(({ channel }) => channel === "eyeWide")!.levels.at(-1), side === "left" ? 0.5 : 1);
  }

  let restReads: number = 0;
  let shading: boolean = false;
  const placements: Set<string> = new Set();
  const shape = AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape({ positions, normals, indices });
  const targets: IAutoMovieMeshMorphTarget[] = prepareHumanLidTargets({
    accuracy: HUMAN_SKIN_ACCURACY,
    rig: lidRig,
    skin: {
      ...skin,
      place: (values) => {
        const key: string = JSON.stringify(values);
        assert.ok(!placements.has(key), `placed a full key or subgroup twice: ${key}`);
        placements.add(key);
        return skin.place(values);
      },
    },
    positions: new Proxy(positions, {
      get(target, key, receiver) {
        if (!shading && typeof key === "string" && /^\d+$/u.test(key)) ++restReads;
        return Reflect.get(target, key, receiver);
      },
    }),
    palette,
    boneIndices,
    weights,
    carried: [],
    gaze: humanGazeJoints(),
    shape: (...args) => {
      shading = true;
      const result = shape(...args);
      shading = false;
      return result;
    },
  });
  // All synthetic lid samples lie in the near band. The keys share their rest points.
  assert.ok(restReads > 0 && restReads <= positions.length);
  assert.ok(placements.size > 0);

  const driven: IAutoMovieMeshMorphTarget[] = targets.filter(({ weight }): boolean => weight !== undefined);
  const leftLids: string[] = driven
    .map(({ name }): string => name)
    .filter((name): boolean => /^left(Upper|Lower)Lid_/.test(name));
  const rightLids: string[] = driven
    .map(({ name }): string => name)
    .filter((name): boolean => /^right(Upper|Lower)Lid_/.test(name));
  assert.ok(leftLids.length > 0, "expected left driven lid targets");
  assert.ok(rightLids.length > 0, "expected right driven lid targets");

  const evaluate: (posed: ReturnType<RigPose.IRigPoser["pose"]>) => readonly number[] =
    RigPose.prepareShapeWeights(driven, skin.poser);
  const restWeights: readonly number[] = evaluate(skin.poser.rest);
  assert.deepEqual(
    driven.map(({ name }, i): [string, number] => [name, restWeights[i]!]).filter(([, weight]): boolean => weight !== 0),
    [],
  );

  // Closing both lids activates driven lid shapes on both eyes independently.
  const blinked: readonly number[] = evaluate(
    skin.poser.pose({
      root: null,
      values: [
        { coordinate: { of: "eyeBlinkLeft" }, value: 1 },
        { coordinate: { of: "eyeBlinkRight" }, value: 1 },
      ],
    }),
  );
  const wokenLeft: readonly string[] = driven
    .filter(({ name }, i): boolean => /^left(Upper|Lower)Lid_/.test(name) && blinked[i]! > 0)
    .map(({ name }): string => name);
  const wokenRight: readonly string[] = driven
    .filter(({ name }, i): boolean => /^right(Upper|Lower)Lid_/.test(name) && blinked[i]! > 0)
    .map(({ name }): string => name);
  assert.ok(wokenLeft.length > 0, "expected eyeBlinkLeft to wake left driven lid targets");
  assert.ok(wokenRight.length > 0, "expected eyeBlinkRight to wake right driven lid targets");

  // Unilateral blinks must wake only their matching side so swapped channels cannot pass.
  const leftOnly: readonly number[] = evaluate(
    skin.poser.pose({
      root: null,
      values: [
        { coordinate: { of: "eyeBlinkLeft" }, value: 1 },
        { coordinate: { of: "eyeBlinkRight" }, value: 0 },
      ],
    }),
  );
  assert.ok(
    driven.some(({ name }, i): boolean => /^left(Upper|Lower)Lid_/.test(name) && leftOnly[i]! > 0),
    "expected unilateral eyeBlinkLeft to wake left driven lid targets",
  );
  assert.deepEqual(
    driven.filter(({ name }, i): boolean => /^right(Upper|Lower)Lid_/.test(name) && leftOnly[i]! !== 0).map(({ name }) => name),
    [],
    "expected unilateral eyeBlinkLeft to leave right driven lid targets at rest",
  );

  const rightOnly: readonly number[] = evaluate(
    skin.poser.pose({
      root: null,
      values: [
        { coordinate: { of: "eyeBlinkLeft" }, value: 0 },
        { coordinate: { of: "eyeBlinkRight" }, value: 1 },
      ],
    }),
  );
  assert.ok(
    driven.some(({ name }, i): boolean => /^right(Upper|Lower)Lid_/.test(name) && rightOnly[i]! > 0),
    "expected unilateral eyeBlinkRight to wake right driven lid targets",
  );
  assert.deepEqual(
    driven.filter(({ name }, i): boolean => /^left(Upper|Lower)Lid_/.test(name) && rightOnly[i]! !== 0).map(({ name }) => name),
    [],
    "expected unilateral eyeBlinkRight to leave left driven lid targets at rest",
  );

  // The second eye takes the reflected shapes of the first one, and they are those that it would
  // solve itself. An eye that turns less far takes them only until its first pose of its own.
  const gaze: readonly IHumanChannelMotion[] = humanGazeJoints();
  for (const [turns, all] of [
    [gaze, true],
    [gaze.map((row: IHumanChannelMotion): IHumanChannelMotion =>
      row.joint === "rightEye" && row.twist !== 0 ? { ...row, twist: 0.8 * row.twist } : row), false],
  ] as const) {
    let reflected: number = 0;
    const [alone, paired] = [undefined, pairHumanSides(positions, indices)].map(
      (partners: Int32Array | undefined): IAutoMovieMeshMorphTarget[] =>
        prepareHumanLidTargets({
          accuracy: HUMAN_SKIN_ACCURACY, rig: lidRig, skin, positions, palette, boneIndices, weights,
          carried: [], gaze: turns, shape,
          ...(partners === undefined ? {} : { partners }),
          onSubStage: ({ counts }): void => {
            reflected = counts!.reflectedTargets!;
          },
        }),
    ) as [IAutoMovieMeshMorphTarget[], IAutoMovieMeshMorphTarget[]];
    const second: number = paired.filter(({ name }): boolean => /^right/u.test(name)).length;
    assert.ok(reflected > 0 && (all ? reflected >= second : reflected < second), `${reflected} of ${second}`);
    assert.deepEqual(paired.map(({ name, weight, indices: rows }) => [name, weight, rows]),
      alone.map(({ name, weight, indices: rows }) => [name, weight, rows]));
    const farthest = (of: (target: IAutoMovieMeshMorphTarget) => ArrayLike<number>): number =>
      paired.reduce((most: number, target, i: number): number =>
        Array.from(of(target)).reduce((far: number, value: number, k: number): number =>
          Math.max(far, Math.abs(value - of(alone[i]!)[k]!)), most), 0);
    assert.ok(farthest(({ positions: shifts }) => shifts) < 1e-9);
    assert.ok(farthest(({ normals: turned }) => turned!) < 1e-6);
  }

  // A disconnected prefix forces a nonidentity row map even for the
  // first moved vertex. No normal neighbour lies on the remote patch.
  const work: number[] = [];
  for (const blocks of [16, 32]) {
    const remote = blocks * vertexCount;
    const remotePositions = Array.from({ length: remote }, (_, i) => [0, -1, i / remote]).flat();
    const padded = [...remotePositions, ...positions];
    const paddedNormals = [...new Array<number>(3 * remote).fill(0), ...normals];
    const paddedIndices = indices.map((v) => v + remote);
    const paddedSkin = prepareHumanTargetShape({
      positions: padded, normals: paddedNormals, indices: paddedIndices,
    });
    const pad = (values: number[]): Float64Array => {
      const result = new Float64Array(remote + vertexCount);
      result.set(values, remote);
      return result;
    };
    const movedRig = deriveHumanLidRig({
      positions: padded, upper: pad(upper), lower: pad(lower), eyes,
    });
    assert.ok(movedRig);
    const remoteWeights = new Array<number>(4 * remote).fill(0);
    for (let i = 0; i < remote; ++i) remoteWeights[4 * i] = 1;
    let bytes = 0;
    const offset = prepareHumanLidTargets({
      accuracy: HUMAN_SKIN_ACCURACY, rig: movedRig, skin, positions: padded, palette,
      boneIndices: [...new Array<number>(4 * remote).fill(0), ...boneIndices],
      weights: [...remoteWeights, ...weights],
      carried: [], gaze: humanGazeJoints(),
      shape: (...args) => {
        bytes = Math.max(bytes, args[0].byteLength);
        return paddedSkin(...args);
      },
    });
    assert.deepEqual(offset.map((target) => ({
      ...target,
      indices: Array.from(target.indices!, (v) => v - remote),
    })), targets);
    assert.ok(bytes > 0);
    work.push(bytes);
  }
  assert.ok(work.every((bytes) => bytes <= 3 * vertexCount * Float64Array.BYTES_PER_ELEMENT),
    JSON.stringify({ vertexCount, work }));
});
