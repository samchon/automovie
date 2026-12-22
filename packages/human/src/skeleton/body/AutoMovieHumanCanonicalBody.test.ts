import { AutoMovieHumanSurfaceOperations as Surface } from "../../kinematics/skeleton/AutoMovieHumanSurfaceOperations";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import { AutoMoviePhysicsPhysicalGeometry } from "@automovie/physics";
import assert from "node:assert/strict";

import type {
  IAutoMovieHumanBindBone,
  IAutoMovieHumanBonePlacement,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSkeleton,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieRenderHumanCartoon,
  AutoMovieRenderHumanPolygon,
  AutoMovieRenderInspection,
} from "@automovie/render";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieHumanBodyAnatomy } from "../../generation/anatomy/AutoMovieHumanBodyAnatomy";
import type { IMotionHumanPerson } from "../../internal/test/people/IMotionHumanPerson";
import { F_AVERAGE } from "../../internal/test/people/F_AVERAGE";
import { M_AVERAGE } from "../../internal/test/people/M_AVERAGE";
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
 *    foot's own axis, the foot's sole stands on the floor with nothing below
 *    it, and
 *    `IAutoMovieBodyMeasure.footBreadth` reads the input breadth. A changed
 *    foot changes alone.
 * 2. The average man with a biacromial breadth 40 mm narrower and broader orders
 *    the shoulder joints' span and the drawn chest width, and the override
 *    leaves the across-back input unchanged.
 * 3. The average man's and woman's drawn head closes at the jaw tip and the
 *    crown, pitches only its jaw ring, encloses the neck pivot, and meets the
 *    upper ear ray at the profile's ear station; the eye attachment and the
 *    mouth contact share the head frame.
 * 4. The average man's drawn chest, compressed 50 mm at rest, scales by
 *    `(D - c) / D` front to back about its back, `D` the chest ring's diameter,
 *    so its front comes in by the compression; every other part keeps unit
 *    scale, and a pose without a compression restores the chest.
 * 5. The average man drawn at rest with the profile `prepare` returns pairs none
 *    of his own parts in a placed-scene collision check and reports one
 *    excluded jointed-body row. Drawn without it, a pair of each kind the
 *    profile excludes collides: the head and neck (a joint's two links), the
 *    two thighs (a declared pair) and the midfoot and a toe's outer phalanx
 *    (one segment). With the profile, his right hand moved to the chest joint
 *    still penetrates the chest past the 10 mm skin give, its witness on one
 *    drawn surface at the measured depth from the other.
 *
 * Guards the forefoot rings that were centred on the midfoot joint and twice
 * the farther toe root's reach wide (m-average 8 mm over its input,
 * overhanging the hallux), the narrowed rings that deepened with their area
 * and sank the sole below the floor, and the measure that read the toed-out
 * foot's lateral box (about 40 mm over its input).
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
          // Both feet point straight ahead (x left, z forward).
          const along: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
          const across: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
          const drawn: IAutoMovieVector3[] = drawnFoot(drawing, side);
          const hull: IAutoMovieVector3[] = hullFoot(body, side);
          const lowest: number = Math.min(...hull.map((p: IAutoMovieVector3): number => p.y));
          // The sole lies on the floor itself, so only its round-off may fall below.
          assert.ok(lowest >= -ROUND_OFF, `${label} foot ${lowest} m stays out of the floor at rest`);
          const sole: number = Math.min(
            ...hullFoot(
              { ...body, profile: { ...body.profile, segments: body.profile.segments.filter((s) => s.bone === `${side}Foot`) } },
              side,
            ).map((p: IAutoMovieVector3): number => p.y),
          );
          assert.ok(Math.abs(sole) < ROUND_OFF, `${label} sole ${sole} m stands on the floor at rest`);

          const length: number = feet[side].footLength / 1000;
          const drawnAlong: number[] = drawn.map((p) => AutoMovieGeometryVector3.dot(p, along));
          const hullAlong: number[] = hull.map((p) => AutoMovieGeometryVector3.dot(p, along));
          assert.ok(Math.abs(span(drawnAlong) - length) < FLOAT32_MARGIN, `${label} drawn length ${span(drawnAlong)} m is ${length} m`);
          assert.ok(Math.abs(Math.max(...hullAlong) - Math.max(...drawnAlong)) < FLOAT32_MARGIN, `${label} toe end`);
          assert.ok(Math.abs(Math.min(...hullAlong) - Math.min(...drawnAlong)) < FLOAT32_MARGIN, `${label} heel end`);
          lengths.push(span(hullAlong));

          const breadth: number = feet[side].footBreadth / 1000;
          const drawnAcross: number = span(drawn.map((p) => AutoMovieGeometryVector3.dot(p, across)));
          const hullAcross: number = span(hull.map((p) => AutoMovieGeometryVector3.dot(p, across)));
          assert.ok(Math.abs(drawnAcross - breadth) <= METHOD * breadth, `${label} drawn breadth ${drawnAcross} m is ${breadth} m`);
          assert.ok(Math.abs(hullAcross - breadth) <= METHOD * breadth, `${label} hull breadth ${hullAcross} m is ${breadth} m`);
          breadths.push(hullAcross);
        }
        const measured: number = Surface.measureHumanoidBodyWithSurfaces(body.skeleton, body.profile).measure.footBreadth;
        const mean: number = (feet.left.footBreadth + feet.right.footBreadth) / 2000;
        assert.ok(Math.abs(measured - mean) <= METHOD * mean, `${name} measure ${measured} m reads the input breadth ${mean} m`);
        if (name === "f-broad-left")
          assert.ok(breadths[0]! - breadths[1]! >= 0.06 * (feet.right.footBreadth / 1000), `${name} broader left foot widens alone: ${breadths[0]} m and ${breadths[1]} m`);
        if (name === "f-long-left")
          assert.ok(lengths[0]! - lengths[1]! >= 0.04 * (feet.right.footLength / 1000), `${name} longer left foot lengthens alone`);
      });
    }
  });

  test("an unmeasured shoulder path follows both acromia and the back neck point", (): void => {
    const params = structuredClone(M_AVERAGE.params);
    const anatomy = params.body.anatomy;
    delete anatomy.acrossBackShoulderWidth;
    anatomy.biacromialBreadth = 400;
    anatomy.acromialHeight = 1400;
    anatomy.cervicaleHeight = 1400;
    assert.equal(AutoMovieHumanBodyAnatomy.resolve(params).acrossBackShoulderWidth, 400);
    anatomy.biacromialBreadth = 360;
    anatomy.cervicaleHeight = 1475;
    // Both half spans are 75-180-195 right triangles.
    assert.equal(AutoMovieHumanBodyAnatomy.resolve(params).acrossBackShoulderWidth, 390);
    anatomy.acrossBackShoulderWidth = 415;
    assert.equal(AutoMovieHumanBodyAnatomy.resolve(params).acrossBackShoulderWidth, 415);
  });

  test("a biacromial breadth orders the shoulder joints and the drawn chest and leaves the across-back input", (): void => {
    const resolved = AutoMovieHumanBodyAnatomy.resolve(M_AVERAGE.params);
    const spans: number[] = [];
    const widths: number[] = [];
    for (const offset of [-40, 0, 40]) {
      const params: IAutoMovieHumanParameters = structuredClone(M_AVERAGE.params);
      params.body.anatomy!.biacromialBreadth = resolved.biacromialBreadth + offset;
      params.body.anatomy!.acrossBackShoulderWidth = resolved.acrossBackShoulderWidth;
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

        const surfaces: IAutoMovieHumanoidSurfaces.ISurfaces = Surface.resolveHumanoidSurfaces(body.skeleton, body.profile);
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

  test("a chest compression flattens the drawn chest about its back and moves nothing else", (): void => {
    draw("m-average", M_AVERAGE.params, M_AVERAGE.mass, (_body, drawing, input): void => {
      const placed: IAutoMovieHumanBonePlacement = input.posed.find((entry): boolean => entry.bone === "chest")!;
      // The chest ring preserves the girth circle's area. Its lateral
      // span is 85% of the shoulders, including the two upper-arm radii.
      const left: IAutoMovieHumanBindBone = bone(input, "leftUpperArm");
      const right: IAutoMovieHumanBindBone = bone(input, "rightUpperArm");
      const width: number =
        0.85 * (left.position[2] - right.position[2] + left.radius + right.radius);
      const depth: number = (2 * bone(input, "chest").radius) ** 2 / width;
      const part: THREE.Mesh = drawing.parts.get("chest")!;
      const vertices: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
        part.geometry.getAttribute("position");
      function wall(index: number): number {
        return new THREE.Vector3().fromBufferAttribute(vertices, index).applyMatrix4(part.matrixWorld).x;
      }
      const front: number = wall(0);
      const back: number = wall(4);
      assert.ok(Math.abs(front - back - depth) < FLOAT32_MARGIN);
      const c: number = 0.05;
      const x: number = placed.position.x;
      const groups: readonly THREE.Object3D[] = drawing.bindings.get("chest")!;
      assert.ok(groups.length > 0);

      drawing.setPose({ posed: input.posed, compression: c });
      assert.ok(Math.abs(wall(0) - front + c) < FLOAT32_MARGIN);
      assert.ok(Math.abs(wall(4) - back) < FLOAT32_MARGIN);
      for (const group of groups) {
        const scale: number = group.scale.x;
        assert.ok(Math.abs(scale - (depth - c) / depth) < ROUND_OFF, "the chest scales by (D - c) / D");
        assert.deepEqual([group.scale.y, group.scale.z], [1, 1]);
        assert.ok(Math.abs(group.position.x - (scale * depth) / 2 - (x - depth / 2)) < ROUND_OFF, "the chest keeps its back");
        assert.ok(Math.abs(group.position.x + (scale * depth) / 2 - (x + depth / 2 - c)) < ROUND_OFF, "the chest front comes in by c");
      }
      for (const [id, targets] of drawing.bindings)
        if (id !== "chest")
          for (const group of targets) assert.deepEqual(group.scale.toArray(), [1, 1, 1], `${id} keeps unit scale`);

      drawing.setPose({ posed: input.posed });
      for (const group of groups) {
        assert.equal(group.scale.x, 1, "a pose without a compression restores the chest");
        assert.ok(Math.abs(group.position.x - x) < ROUND_OFF);
      }
    });
  });

  test("the prepared profile excludes the figure's own jointed pairs and still confirms a hand pressed into the chest", async (): Promise<void> => {
    const body: IAutoMovieHumanCanonicalBody.IBody = AutoMovieHumanCanonicalBody.prepare(M_AVERAGE.params, {
      id: "m-average",
      mass: M_AVERAGE.mass,
    });
    const rest: Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed"> = AutoMovieHumanCanonicalBody.display(body);
    const geometry: IAutoMoviePreparePhysicalGeometry.IQueries = await AutoMoviePhysicsPhysicalGeometry.prepare();
    function observe(
      posed: readonly IAutoMovieHumanBonePlacement[],
      profile: boolean,
      inspect?: (drawing: AutoMovieRenderHumanPolygon.IDrawing, result: AutoMovieRenderInspection.IPlacedSceneCollisionResult) => void,
    ): AutoMovieRenderInspection.IPlacedSceneCollisionResult {
      const drawing: AutoMovieRenderHumanPolygon.IDrawing = AutoMovieRenderHumanPolygon.build(
        { bones: rest.bones, posed: [...posed] },
        profile ? { profile: body.profile } : {},
      );
      try {
        const root: THREE.Scene = new THREE.Scene();
        root.add(drawing.object);
        root.updateMatrixWorld(true);
        const result: AutoMovieRenderInspection.IPlacedSceneCollisionResult = AutoMovieRenderInspection.observePlacedSceneCollisions({
          time: { filmTime: 0 },
          layers: [{ id: "main", root, localSeconds: 0 }],
          geometry,
          limits: { comparisons: 1_000_000, posedVertices: 10_000_000, surfaceTriangles: 100_000_000, sweptCells: 1_000 },
        });
        inspect?.(drawing, result);
        return result;
      } finally {
        drawing.dispose();
      }
    }
    function pairs(result: AutoMovieRenderInspection.IPlacedSceneCollisionResult): string[] {
      return result.findings.map((finding: IAutoMovieInspectionDiagnostics.IFinding): string =>
        (finding.paths ?? [])
          .map((path: string): string => path.split("human.polygon.").pop()!)
          .sort((a: string, b: string): number => a.localeCompare(b))
          .join(" | "),
      );
    }

    // At rest with the profile.
    const declared: AutoMovieRenderInspection.IPlacedSceneCollisionResult = observe(rest.posed, true);
    assert.deepEqual(pairs(declared), [], "at rest with its profile, no pair of the figure's own parts is a finding");
    assert.equal(
      declared.coverage.filter((row): boolean => row.success === false && row.type === "excluded" && row.reason === "jointed-body").length,
      1,
      "the figure reports one excluded jointed-body row",
    );

    // At rest without the profile.
    const undeclared: string[] = pairs(observe(rest.posed, false));
    for (const [label, pair] of [
      ["a joint's two links", /^head\.children\[0\] \| neck\.children\[0\]$/u],
      // The midfoot and a toe's middle or distal phalanx, which no joint links.
      ["two parts of one segment", /^leftMidfoot\.children\[0\] \| leftToe\d(Intermediate|Distal)\.children\[0\]$/u],
    ] as const)
      assert.ok(undeclared.some((found: string): boolean => pair.test(found)),
        `at rest without a profile, ${label} gives a finding among ${undeclared.join(", ")}`);
    assert.equal(
      undeclared.some((found: string): boolean => /^leftUpperLeg\.children\[0\] \| rightUpperLeg\.children\[0\]$/u.test(found)),
      false,
      "at rest, leftUpperLeg and rightUpperLeg stay separated across the sagittal midline without any exclusion",
    );

    // Crossed thighs must still be caught with the profile active (no blanket thigh exclusion).
    const crossedThighs: Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed"> =
      AutoMovieHumanCanonicalBody.display(body, {
        skeleton: body.skeleton.id,
        root: null,
        joints: [
          { bone: "leftUpperLeg", abduction: -20, flexion: 10, twist: 0 },
          { bone: "rightUpperLeg", abduction: -20, flexion: -10, twist: 0 },
        ],
      });
    assert.ok(
      pairs(observe(crossedThighs.posed, true)).some((found: string): boolean =>
        /^leftUpperLeg\.children\[0\] \| rightUpperLeg\.children\[0\]$/u.test(found),
      ),
      "with its profile, crossed thighs must still report a confirmed penetration",
    );

    // The right hand at the chest joint, with the profile.
    const chest: IAutoMovieHumanBonePlacement = rest.posed.find((entry): boolean => entry.bone === "chest")!;
    const reached: IAutoMovieHumanBonePlacement[] = rest.posed.map(
      (entry: IAutoMovieHumanBonePlacement): IAutoMovieHumanBonePlacement =>
        entry.bone === "rightHand" ? { ...entry, position: { ...chest.position } } : entry,
    );
    observe(reached, true, (drawing, result): void => {
      const prefix: string = "human.polygon/human.polygon.surface/human.polygon.";
      const paths: string[] = [`${prefix}chest.children[0]`, `${prefix}rightHand.children[0]`];
      const finding: IAutoMovieInspectionDiagnostics.IFinding | undefined = result.findings.find(
        (entry): boolean => entry.key === JSON.stringify(["main", "frame", ...paths]),
      );
      assert.deepEqual(
        [finding?.check, finding?.code, finding?.category, finding?.confidence, finding?.paths],
        ["collision", "scene-penetration", "error", "confirmed", paths],
        "the placed hand and chest of one actor give a confirmed error",
      );
      const { time, point, measurements } = finding!.witness;
      const separation: IAutoMovieInspectionDiagnostics.IMeasurement | undefined = measurements?.find(
        (entry): boolean => entry.name === "separation",
      );
      assert.equal(time?.filmTime, 0);
      assert.equal(separation?.unit, "m");
      assert.ok(typeof separation?.value === "number" && separation.value < -0.01, "the located sample exceeds the 10 mm skin give");
      const witness: THREE.Vector3 = new THREE.Vector3(point!.x, point!.y, point!.z);
      const chestDistance: number = distanceToSurface(drawing.parts.get("chest")!, witness);
      const handDistance: number = distanceToSurface(drawing.parts.get("rightHand")!, witness);
      assert.ok(Math.min(chestDistance, handDistance) < 1e-6, "one drawn surface contains the witness");
      assert.ok(
        Math.abs(Math.max(chestDistance, handDistance) + Number(separation!.value)) < 1e-6,
        "the other drawn surface is one measured depth away",
      );
    });
  });
});

/** Unsigned world-space distance to a polygon module's drawn triangles. */
function distanceToSurface(mesh: THREE.Mesh, point: THREE.Vector3): number {
  const indices: THREE.BufferAttribute = mesh.geometry.getIndex()!;
  const triangle: THREE.Triangle = new THREE.Triangle();
  const closest: THREE.Vector3 = new THREE.Vector3();
  let squared: number = Infinity;
  for (let i: number = 0; i < indices.count; i += 3) {
    mesh.getVertexPosition(indices.getX(i), triangle.a).applyMatrix4(mesh.matrixWorld);
    mesh.getVertexPosition(indices.getX(i + 1), triangle.b).applyMatrix4(mesh.matrixWorld);
    mesh.getVertexPosition(indices.getX(i + 2), triangle.c).applyMatrix4(mesh.matrixWorld);
    squared = Math.min(squared, triangle.closestPointToPoint(point, closest).distanceToSquared(point));
  }
  return Math.sqrt(squared);
}

/** Round-off of a few additions on metre-scale values. */
const ROUND_OFF: number = 1e-12;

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
            AutoMovieGeometryVector3.add(
              segment.neutral.position,
              AutoMovieGeometryQuaternion.rotateVector(
                segment.neutral.rotation,
                AutoMovieGeometryVector3.add(shape.transform.position, AutoMovieGeometryQuaternion.rotateVector(shape.transform.rotation, p)),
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
