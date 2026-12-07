import assert from "node:assert/strict";
import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanBindBone,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSkeleton,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieRenderHumanCartoon,
  AutoMovieRenderHumanPolygon,
} from "@automovie/render";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieHumanBodyAnatomy } from "../generation/AutoMovieHumanBodyAnatomy";
import { AutoMovieHumanFootPrior } from "../generation/AutoMovieHumanFootPrior";
import type { IMotionHumanPerson } from "../internal/test/people/IMotionHumanPerson";
import { F_AVERAGE } from "../internal/test/people/F_AVERAGE";
import { M_AVERAGE } from "../internal/test/people/M_AVERAGE";
import { AutoMovieHumanCanonicalBody } from "./AutoMovieHumanCanonicalBody";

/**
 * The stock body's drawn polygon and its physical profile reach the bind
 * measurements they were built from.
 *
 * Scenarios:
 *
 * 1. The average man and woman, and the woman with a left foot 8 percent
 *    broader or 5 percent longer: each foot's drawn forefoot and its foot and
 *    toe hulls span the input length along and the input breadth across the
 *    foot's own toed-out axis, the sole rests above the floor, and
 *    `IAutoMovieBodyMeasure.footBreadth` reads the input breadth. A changed
 *    foot changes alone.
 * 2. The average man with a biacromial breadth 40 mm narrower and broader orders
 *    the shoulder joints' span and the drawn chest width, and the override
 *    leaves the across-back input unchanged.
 * 3. The average man's and woman's drawn head closes at the jaw tip and the
 *    crown, pitches only its jaw ring, encloses the neck pivot, and meets the
 *    upper ear ray at the profile's ear station; the eye attachment and the
 *    mouth contact share the head frame.
 *
 * Guards the forefoot rings that were centred on the midfoot joint and twice
 * the farther toe root's reach wide (m-average 8 mm over its input,
 * overhanging the hallux), the narrowed rings that deepened with their area
 * and sank the sole below the floor, and the measure that read the toed-out
 * foot's lateral box (about 40 mm over its input).
 *
 * @evidence contracts/development/testing.md#behavioral-verification Prepares real bodies from typed parameters, reads the drawn polygon's position buffers, the profile's foot and toe hulls, the engine's measure and surfaces of that rig and profile, and intersects rays with the drawn head mesh.
 * @evidence contracts/development/testing.md#independent-expectations Compares with the typed input lengths and breadths projected on the declared foot prior's own axes, with the joint positions of the jaw, eyes and head, and with the profile's ear station. Lengths allow single-precision vertices; breadths allow the polygon method's 2.5 percent, toe roots at joint centres inside the skin with round-girth radii.
 * @evidence contracts/development/common.md#meaningful-documentation Lists the stock and changed bodies, the geometry observed for each and the defects the foot readings guard.
 */
describe("AutoMovieHumanCanonicalBody", (): void => {
  test("a drawn and solid foot spans its input length and breadth and rests above the floor", (): void => {
    const variants: [name: string, person: IMotionHumanPerson, change?: (feet: IFeet) => void][] = [
      ["m-average", M_AVERAGE],
      ["f-average", F_AVERAGE],
      ["f-broad-left", F_AVERAGE, (feet: IFeet): void => void (feet.left.footBreadth *= 1.08)],
      ["f-long-left", F_AVERAGE, (feet: IFeet): void => void (feet.left.footLength *= 1.05)],
    ];
    for (const [name, person, change] of variants) {
      const params: IAutoMovieHumanParameters = structuredClone(person.params);
      const feet: IFeet = params.extremities!.feet!;
      change?.(feet);
      draw(name, params, person.mass, (body: IAutoMovieHumanCanonicalBody.IBody, drawing: AutoMovieRenderHumanPolygon.IDrawing): void => {
        const breadths: number[] = [];
        const lengths: number[] = [];
        for (const side of ["left", "right"] as const) {
          const label: string = `${name} ${side}`;
          const yaw: number = AutoMovieHumanFootPrior.PRIOR.yaw * (side === "left" ? 1 : -1);
          // The foot's own axes in the canonical frame (x left, z forward).
          const along: IAutoMovieVector3 = { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) };
          const across: IAutoMovieVector3 = { x: Math.cos(yaw), y: 0, z: -Math.sin(yaw) };
          const drawn: IAutoMovieVector3[] = drawnFoot(drawing, side);
          const hull: IAutoMovieVector3[] = hullFoot(body, side);
          const lowest: number = Math.min(...hull.map((p: IAutoMovieVector3): number => p.y));
          assert.ok(lowest >= 0, `${label} sole ${lowest} m stays above the floor at rest`);

          const length: number = feet[side].footLength / 1000;
          const drawnAlong: number[] = drawn.map((p) => AutoMovieEngineVector3.dot(p, along));
          const hullAlong: number[] = hull.map((p) => AutoMovieEngineVector3.dot(p, along));
          assert.ok(Math.abs(span(drawnAlong) - length) < FLOAT32_MARGIN, `${label} drawn length ${span(drawnAlong)} m is ${length} m`);
          assert.ok(Math.abs(Math.max(...hullAlong) - Math.max(...drawnAlong)) < FLOAT32_MARGIN, `${label} toe end`);
          assert.ok(Math.abs(Math.min(...hullAlong) - Math.min(...drawnAlong)) < FLOAT32_MARGIN, `${label} heel end`);
          lengths.push(span(hullAlong));

          const breadth: number = feet[side].footBreadth / 1000;
          const drawnAcross: number = span(drawn.map((p) => AutoMovieEngineVector3.dot(p, across)));
          const hullAcross: number = span(hull.map((p) => AutoMovieEngineVector3.dot(p, across)));
          assert.ok(Math.abs(drawnAcross - breadth) <= METHOD * breadth, `${label} drawn breadth ${drawnAcross} m is ${breadth} m`);
          assert.ok(Math.abs(hullAcross - breadth) <= METHOD * breadth, `${label} hull breadth ${hullAcross} m is ${breadth} m`);
          breadths.push(hullAcross);
        }
        const measured: number = AutoMovieEngineKinematics.measureAutoMovieHumanoidBodyWithSurfaces(body.skeleton, body.profile).measure.footBreadth;
        const mean: number = (feet.left.footBreadth + feet.right.footBreadth) / 2000;
        assert.ok(Math.abs(measured - mean) <= METHOD * mean, `${name} measure ${measured} m reads the input breadth ${mean} m`);
        if (name === "f-broad-left")
          assert.ok(breadths[0]! - breadths[1]! >= 0.06 * (feet.right.footBreadth / 1000), `${name} broader left foot widens alone`);
        if (name === "f-long-left")
          assert.ok(lengths[0]! - lengths[1]! >= 0.04 * (feet.right.footLength / 1000), `${name} longer left foot lengthens alone`);
      });
    }
  });

  test("a biacromial breadth orders the shoulder joints and the drawn chest and leaves the across-back input", (): void => {
    const resolved = AutoMovieHumanBodyAnatomy.resolve(M_AVERAGE.params);
    const spans: number[] = [];
    const widths: number[] = [];
    for (const offset of [-40, 0, 40]) {
      const params: IAutoMovieHumanParameters = structuredClone(M_AVERAGE.params);
      params.body.anatomy!.biacromialBreadth = resolved.biacromialBreadth + offset;
      const measures = AutoMovieHumanBodyAnatomy.resolve(params);
      assert.equal(measures.acrossBackShoulderWidth, resolved.acrossBackShoulderWidth);
      draw(`m-average ${offset} mm`, params, M_AVERAGE.mass, (_body, drawing, input): void => {
        spans.push(bone(input, "leftUpperArm").position[2] - bone(input, "rightUpperArm").position[2]);
        const chest: THREE.Box3 = new THREE.Box3().setFromObject(drawing.parts.get("chest")!);
        widths.push(chest.max.z - chest.min.z);
      });
    }
    assert.ok(spans[0]! < spans[1]! && spans[1]! < spans[2]!, `shoulder joint spans ${spans}`);
    assert.ok(widths[0]! < widths[1]! && widths[1]! < widths[2]!, `drawn chest widths ${widths}`);
  });

  test("the drawn head closes at its landmarks, encloses the neck pivot and meets the ear ray", (): void => {
    for (const [name, person] of [
      ["m-average", M_AVERAGE],
      ["f-average", F_AVERAGE],
    ] as const)
      draw(name, structuredClone(person.params), person.mass, (body, drawing, input): void => {
        const pivot: IAutoMovieHumanBindBone = bone(input, "head");
        const head: AutoMovieRenderHumanPolygon.IDrawingHead = drawing.head;
        const mesh: THREE.Mesh = drawing.parts.get("head")!;
        const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = mesh.geometry.getAttribute("position");
        const index: THREE.BufferAttribute = mesh.geometry.getIndex()!;
        assert.ok(Math.abs(head.min[1] - (bone(input, "jaw").tip![1] - pivot.position[1])) < FLOAT32_MARGIN, `${name} chin`);
        assert.ok(Math.abs(head.max[1] - (pivot.tip![1] - pivot.position[1])) < FLOAT32_MARGIN, `${name} crown`);

        // The drawn module lays its rings' points first, eight to a ring: the
        // jaw ring pitched along the jaw line, then the level cranial rings.
        const rise = (ring: number): number => {
          const heights: number[] = Array.from({ length: 8 }, (_: unknown, i: number): number => position.getY(8 * ring + i));
          return Math.max(...heights) - Math.min(...heights);
        };
        assert.ok(rise(0) > FLOAT32_MARGIN && rise(1) < FLOAT32_MARGIN && rise(2) < FLOAT32_MARGIN, `${name} only the jaw ring is pitched`);

        const below: number[] = hits(position, index, new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, -1, 0))).map((p) => -p.y);
        assert.ok(below.length > 0 && Math.min(...below) > FLOAT32_MARGIN, `${name} head encloses the neck pivot`);

        const surfaces: IAutoMovieHumanoidSurfaces.ISurfaces = AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfaces(body.skeleton, body.profile);
        const station: IAutoMovieVector3 = body.profile.earRayOrigin!;
        const right: IAutoMovieHumanoidSurfaces.IFrame = surfaces.regions.earRight;
        const left: IAutoMovieHumanoidSurfaces.IFrame = surfaces.regions.earLeft;
        // The head-local drawing frame is (x forward, y up, z left).
        const shell: number[] = hits(position, index, new THREE.Ray(new THREE.Vector3(station.z, station.y, 0), new THREE.Vector3(0, 0, -1))).map((p) => -p.z);
        assert.ok(Math.abs(right.point.y - station.y) < FLOAT32_MARGIN && Math.abs(right.point.z - station.z) < FLOAT32_MARGIN, `${name} ear ray height and depth`);
        assert.ok(Math.abs(-right.point.x - Math.min(...shell)) < FLOAT32_MARGIN, `${name} upper ear ray meets the visible head shell`);
        assert.deepEqual(
          { point: left.point, normal: left.normal },
          { point: { ...right.point, x: -right.point.x }, normal: { ...right.normal, x: -right.normal.x } },
        );

        const leftEye: IAutoMovieHumanBindBone = bone(input, "leftEye");
        const anchors: AutoMovieRenderHumanCartoon.IHeadAnchors = head.anchors!;
        const mouth: IAutoMovieHumanoidSurfaces.IFrame = surfaces.regions.mouth;
        assert.ok(Math.abs(anchors.leftEye[0] - (leftEye.position[1] - pivot.position[1])) < FLOAT32_MARGIN, `${name} eye height`);
        assert.ok(Math.abs(anchors.leftEye[1] - (leftEye.position[2] - pivot.position[2])) < FLOAT32_MARGIN, `${name} eye side`);
        assert.equal(mouth.bone, "head");
        assert.ok(Math.abs(anchors.mouth[0] - mouth.point.y) < 0.003, `${name} mouth attachment and contact share the head frame`);
      });
  });
});

/** The two feet of a person's parameters. */
type IFeet = NonNullable<NonNullable<IAutoMovieHumanParameters["extremities"]>["feet"]>;

/** Prepare a body, draw its stock polygon, read it, then dispose the drawing. */
function draw(
  id: string,
  params: IAutoMovieHumanParameters,
  mass: number,
  read: (
    body: IAutoMovieHumanCanonicalBody.IBody,
    drawing: AutoMovieRenderHumanPolygon.IDrawing,
    input: Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed">,
  ) => void,
): void {
  const body: IAutoMovieHumanCanonicalBody.IBody = AutoMovieHumanCanonicalBody.prepare(params, { id, mass });
  const input: Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed"> = AutoMovieHumanCanonicalBody.display(body);
  const drawing: AutoMovieRenderHumanPolygon.IDrawing = AutoMovieRenderHumanPolygon.build(input);
  try {
    drawing.object.updateMatrixWorld(true);
    read(body, drawing, input);
  } finally {
    drawing.dispose();
  }
}

function bone(input: Pick<IAutoMovieHumanSkeleton.IOutput, "bones">, id: string): IAutoMovieHumanBindBone {
  return input.bones.find((entry: IAutoMovieHumanBindBone): boolean => entry.bone === id)!;
}

/** The drawn foot and toe vertices of one side, in the canonical frame. */
function drawnFoot(drawing: AutoMovieRenderHumanPolygon.IDrawing, side: "left" | "right"): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  const point: THREE.Vector3 = new THREE.Vector3();
  for (const [id, mesh] of drawing.parts) {
    if (!id.startsWith(side) || !/Subtalar|Midfoot|Hallux|Toe[2-5]/u.test(id)) continue;
    const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = mesh.geometry.getAttribute("position");
    for (let i: number = 0; i < position.count; ++i) {
      point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      // The drawing's Human frame is (x forward, z left); the canonical (x left, z forward).
      points.push({ x: point.z, y: point.y, z: point.x });
    }
  }
  return points;
}

/** The foot and toe hull points of one side at rest, in the canonical frame. */
function hullFoot(body: IAutoMovieHumanCanonicalBody.IBody, side: "left" | "right"): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  for (const segment of body.profile.segments) {
    if (segment.bone !== `${side}Foot` && segment.bone !== `${side}Toes`) continue;
    for (const shape of segment.shapes)
      if (shape.kind === "hull")
        for (const p of shape.points)
          points.push(
            AutoMovieEngineVector3.add(
              segment.neutral.position,
              AutoMovieEngineQuaternion.rotateVector(
                segment.neutral.rotation,
                AutoMovieEngineVector3.add(shape.transform.position, AutoMovieEngineQuaternion.rotateVector(shape.transform.rotation, p)),
              ),
            ),
          );
  }
  return points;
}

/** Every point where a ray meets an indexed triangle mesh, front or back. */
function hits(
  position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  index: THREE.BufferAttribute,
  ray: THREE.Ray,
): THREE.Vector3[] {
  const found: THREE.Vector3[] = [];
  const a: THREE.Vector3 = new THREE.Vector3();
  const b: THREE.Vector3 = new THREE.Vector3();
  const c: THREE.Vector3 = new THREE.Vector3();
  for (let i: number = 0; i < index.count; i += 3) {
    const hit: THREE.Vector3 | null = ray.intersectTriangle(
      a.fromBufferAttribute(position, index.getX(i)),
      b.fromBufferAttribute(position, index.getX(i + 1)),
      c.fromBufferAttribute(position, index.getX(i + 2)),
      false,
      new THREE.Vector3(),
    );
    if (hit !== null) found.push(hit);
  }
  return found;
}

function span(values: readonly number[]): number {
  return Math.max(...values) - Math.min(...values);
}

/* Ten micrometres allow single-precision vertices for bodies below 2 m. */
const FLOAT32_MARGIN: number = 1e-5;

/*
 * The polygon forefoot's share of breadth error: its toe roots are joint
 * centres inside the skin and carry round-girth radii, where the input breadth
 * is read across the skin.
 */
const METHOD: number = 0.025;
