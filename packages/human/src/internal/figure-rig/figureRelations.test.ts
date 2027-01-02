import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySeparationOperations,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieRigJoint,
  IAutoMovieRigRelationApart,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanFigure } from "./IHumanFigure";
import { figureRelations } from "./figureRelations";
import { figureWarnings } from "./figureWarnings";
import { restFrames } from "./restFrames";

test("each forearm keeps its own rest overlap and a separated palm gets no allowance", () => {
  const zero = { x: 0, y: 0, z: 0 };
  // Binary fractions make the shallow and deep distances exact in metres.
  const offsets = new Map([
    ["hips", 0], ["spine", 1], ["chest", 2],
    ["leftUpperArm", 0], ["leftLowerArm", 63 / 512], ["leftHand", 0.25],
    ["rightLowerArm", -3 / 32], ["rightHand", -0.25],
  ]);
  const solids: IHumanFigure["solids"] = [...offsets].map(([bone, x]) => ({
    carrier: { bone, parent: bone === "hips" ? null : "hips", origin: { x, y: 0, z: 0 } },
    shapes: [{
      kind: "sphere", material: "skin", radius: 1 / 16, id: bone,
      transform: { position: zero, rotation: AutoMovieGeometryQuaternion.identity() },
    }],
  }));
  const joints: IAutoMovieRigJoint[] = solids.slice(1).map(({ carrier: { bone, origin } }) => ({
    id: bone, parent: "hips", child: bone,
    frame: { position: origin, rotation: AutoMovieGeometryQuaternion.identity() },
    motion: { type: "axes", axes: [] },
  }));
  const relations = figureRelations({ solids }, restFrames(joints));
  assert.equal(relations.length, 12);
  const expected = new Map([["leftLowerArm/hips", -1 / 512], ["rightLowerArm/hips", -1 / 32]]);
  const ids = new Set(relations.map(({ id }) => id));
  for (const side of ["left", "right"])
    for (const part of ["LowerArm", "Hand"])
      for (const trunk of ["hips", "spine", "chest"])
        assert.ok(ids.has(`${side}${part}/${trunk}`));
  for (const { id, gap, tolerance } of relations) {
    assert.equal(gap, expected.get(id) ?? 0, id);
    assert.equal(tolerance, 0.001);
  }
  const links = solids.map(({ carrier: { bone }, shapes }) => ({ id: bone, mass: null, solids: shapes }));
  const warnings = figureWarnings({ type: "rig", id: "arms", links, joints, relations });
  const deep = warnings.filter(({ reason }) => reason.includes("32 mm deep"));
  assert.equal(deep.length, 1);
  for (const id of expected.keys()) assert.ok(String(deep[0]!.value).includes(id));
});

test("disjoint rest boxes skip hull separation builds while overlapping rotated shapes match direct separation exactly", () => {
  const cubePoints = (half: number): IAutoMovieVector3[] => {
    const out: IAutoMovieVector3[] = [];
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const sz of [-1, 1])
          out.push({ x: sx * half, y: sy * half, z: sz * half });
    return out;
  };
  let hullReads: number = 0;
  const makeHull = (
    id: string,
    half: number,
    transform: IAutoMovieRigidTransform,
  ): IAutoMoviePhysicalShapeHull => ({
    kind: "hull",
    material: "skin",
    id,
    points: cubePoints(half),
    transform,
    get hull() {
      ++hullReads;
      return undefined;
    },
  });
  const unoptimized = (
    solids: IHumanFigure["solids"],
    frames: ReadonlyMap<string, IAutoMovieRigidTransform>,
  ): readonly IAutoMovieRigRelationApart[] => {
    const armNames: ReadonlySet<string> = new Set(["leftLowerArm", "leftHand", "rightLowerArm", "rightHand"]);
    const trunkNames: ReadonlySet<string> = new Set(["hips", "spine", "chest"]);
    const segments = solids
      .map(({ carrier: { bone }, shapes }) => ({ bone, shapes }))
      .filter(({ bone }) => armNames.has(bone) || trunkNames.has(bone));
    const { pairs, read } = AutoMovieGeometrySeparationOperations.prepareSeparationSet({
      bodies: [{ bones: segments.map(({ bone }) => bone), segments }],
      gap: (first, second) => (armNames.has(first.bone) === armNames.has(second.bone) ? null : 0),
    });
    const rest: readonly Float64Array[] = [
      Float64Array.from(segments.flatMap(({ bone }) => {
        const frame = frames.get(bone);
        if (frame === undefined) return [0, 0, 0, 0, 0, 0, 1];
        const { position: p, rotation: r } = frame;
        return [p.x, p.y, p.z, r.x, r.y, r.z, r.w];
      })),
    ];
    const out = AutoMovieGeometrySeparationOperations.createSeparation();
    return pairs.map(({ first, second }, pair): IAutoMovieRigRelationApart => {
      const [arm, trunk] = armNames.has(first.bone) ? [first.bone, second.bone] : [second.bone, first.bone];
      read(pair, rest, out);
      return { type: "apart", id: `${arm}/${trunk}`, a: [arm], b: [trunk], gap: Math.min(0, out.distance), tolerance: 0.001 };
    });
  };
  const identityTransform: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieGeometryQuaternion.identity(),
  };
  const turnZ45 = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(45);
  const turnY30 = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30);

  // 1. Completely disjoint arm and trunk boxes at rest: 0 hull separation builds.
  const separatedSolids: IHumanFigure["solids"] = [
    ["hips", 0, 0], ["spine", 0, 0.3], ["chest", 0, 0.6],
    ["leftLowerArm", 0.4, 0], ["leftHand", 0.4, -0.3],
    ["rightLowerArm", -0.4, 0], ["rightHand", -0.4, -0.3],
  ].map(([bone, x, y]) => ({
    carrier: { bone: bone as string, parent: bone === "hips" ? null : "hips", origin: { x: x as number, y: y as number, z: 0 } },
    shapes: [
      makeHull(`${bone}-a`, 0.05, identityTransform),
      makeHull(`${bone}-b`, 0.05, { position: { x: 0, y: 0.08, z: 0 }, rotation: turnY30 }),
    ],
  }));
  const separatedFrames = new Map<string, IAutoMovieRigidTransform>(
    separatedSolids.map(({ carrier: { bone, origin } }) => [bone, { position: origin, rotation: turnZ45 }]),
  );
  hullReads = 0;
  const separatedFast = figureRelations({ solids: separatedSolids }, separatedFrames);
  const separatedFastReads: number = hullReads;
  hullReads = 0;
  const separatedControl = unoptimized(separatedSolids, separatedFrames);
  const separatedControlReads: number = hullReads;
  assert.equal(separatedFastReads, 0);
  assert.equal(separatedControlReads, 14);
  assert.equal(separatedFast.length, 12);
  for (let i: number = 0; i < separatedControl.length; ++i) {
    assert.deepEqual(separatedFast[i], separatedControl[i]);
    assert.ok(Object.is(separatedFast[i]!.gap, separatedControl[i]!.gap));
  }

  // 2. Rotated shapes where only one hull pair overlaps (leftLowerArm-a vs hips-a) plus
  //    capsule/box shapes on other links: only overlapping hulls are prepared and all 12
  //    outputs match the unoptimized separation path bit-for-bit.
  const overlappingSolids: IHumanFigure["solids"] = [
    {
      carrier: { bone: "hips", parent: null, origin: { x: 0, y: 0, z: 0 } },
      shapes: [
        makeHull("hips-a", 0.08, { position: { x: 0, y: 0, z: 0 }, rotation: turnY30 }),
        makeHull("hips-far", 0.04, { position: { x: 0, y: -0.35, z: 0 }, rotation: identityTransform.rotation }),
      ],
    },
    {
      carrier: { bone: "spine", parent: "hips", origin: { x: 0, y: 0.4, z: 0 } },
      shapes: [{
        kind: "box", material: "skin", id: "spine-box",
        halfExtents: { x: 0.08, y: 0.08, z: 0.06 },
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: turnZ45 },
      }],
    },
    {
      carrier: { bone: "chest", parent: "spine", origin: { x: 0, y: 0.8, z: 0 } },
      shapes: [{
        kind: "capsule", material: "skin", id: "chest-cap",
        radius: 0.05, halfLength: 0.06,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: turnZ45 },
      }],
    },
    {
      carrier: { bone: "leftLowerArm", parent: "chest", origin: { x: 0.12, y: 0, z: 0 } },
      shapes: [
        makeHull("leftLowerArm-a", 0.08, { position: { x: 0, y: 0, z: 0 }, rotation: turnZ45 }),
        makeHull("leftLowerArm-far", 0.04, { position: { x: 0.5, y: 0, z: 0 }, rotation: identityTransform.rotation }),
      ],
    },
    {
      carrier: { bone: "leftHand", parent: "leftLowerArm", origin: { x: 0.06, y: 0.4, z: 0 } },
      shapes: [{
        kind: "box", material: "skin", id: "leftHand-box",
        halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: turnY30 },
      } as IAutoMoviePhysicalShape],
    },
    {
      carrier: { bone: "rightLowerArm", parent: "chest", origin: { x: -0.5, y: 0, z: 0 } },
      shapes: [makeHull("rightLowerArm-a", 0.06, identityTransform)],
    },
    {
      carrier: { bone: "rightHand", parent: "rightLowerArm", origin: { x: -0.05, y: 0.8, z: 0 } },
      shapes: [{
        kind: "capsule", material: "skin", id: "rightHand-cap",
        radius: 0.04, halfLength: 0.05,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: turnY30 },
      }],
    },
  ];
  const overlappingFrames = new Map<string, IAutoMovieRigidTransform>(
    overlappingSolids.map(({ carrier: { bone, origin } }) => [
      bone,
      { position: origin, rotation: bone === "leftLowerArm" ? turnY30 : identityTransform.rotation },
    ]),
  );
  hullReads = 0;
  const overlappingFast = figureRelations({ solids: overlappingSolids }, overlappingFrames);
  const overlappingFastReads: number = hullReads;
  hullReads = 0;
  const overlappingControl = unoptimized(overlappingSolids, overlappingFrames);
  const overlappingControlReads: number = hullReads;
  assert.equal(overlappingFastReads, 2);
  assert.equal(overlappingControlReads, 5);
  assert.equal(overlappingFast.length, 12);
  assert.ok(overlappingFast.some(({ id, gap }) => id === "leftLowerArm/hips" && gap < 0));
  assert.ok(overlappingFast.some(({ id, gap }) => id === "leftHand/spine" && gap < 0));
  assert.ok(overlappingFast.some(({ id, gap }) => id === "rightHand/chest" && gap < 0));
  for (let i: number = 0; i < overlappingControl.length; ++i) {
    assert.deepEqual(overlappingFast[i], overlappingControl[i]);
    assert.ok(Object.is(overlappingFast[i]!.gap, overlappingControl[i]!.gap));
  }
});
