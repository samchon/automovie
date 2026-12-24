import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryPhysicalHullFaces,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieError,
  IAutoMovieHumanBindBone,
  IAutoMovieHumanBonePlacement,
  IAutoMovieHumanInput,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieRenderHumanPolygon } from "@automovie/render";
import * as THREE from "three";

import { here } from "../../internal/test/here";
import { CAPTURE_BODIES } from "../internal/CAPTURE_BODIES";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { captureBody } from "./captureBody";
import { colliderCaseExterior } from "./internal/colliderCaseExterior";
import { colliderCaseInside } from "./internal/colliderCaseInside";
import { colliderCaseNearest } from "./internal/colliderCaseNearest";
import { takeValue } from "./takeValue";

/*
 * Capture cases of the polygon man's colliders against its drawn surface
 * (`colliders-<body>`), one for each body of `CAPTURE_BODIES`: the body
 * stands at its T-pose rest, where the physical segments' shapes are placed by
 * each segment's neutral transform and the drawing by each joint's rest
 * position, and the two are measured against each other in both directions.
 */
export function* colliderCases(
  names: readonly (string | IAutoMovieHumanInput)[] = CAPTURE_BODIES,
  only?: (name: string) => boolean,
): Iterable<IMotionCaptureCase> {
  const location = here();
  for (const input of names) {
    const id = typeof input === "string" ? input : input.id;
    const caseName = `colliders-${id}`;
    if (only !== undefined && !only(caseName)) continue;
    const compiler = new AutoMovieCompiler();
    const found: IAutoMovieError[] = [];
    try {
      const subject = captureBody(input, location);
      const bones = takeValue(compiler.model.product(subject, { type: "polygonBind" }), found);
      const { segments } = takeValue(compiler.model.product(subject, { type: "humanSegments" }), found);
      const humanoid = takeValue(compiler.model.product(subject, { type: "humanoid" }), found);
      const posed: IAutoMovieHumanBonePlacement[] = bones.map(
        (bone: IAutoMovieHumanBindBone): IAutoMovieHumanBonePlacement => ({
          bone: bone.bone,
          position: { x: bone.position[0], y: bone.position[1], z: bone.position[2] },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        }),
      );
      const drawing: AutoMovieRenderHumanPolygon.IDrawing =
        AutoMovieRenderHumanPolygon.build({ bones: [...bones], posed });
      const meshes: IMesh[] = [];
      for (const joint of humanoid.joints) {
        const part: THREE.Mesh | undefined = drawing.parts.get(joint.bone);
        if (part === undefined || joint.bone.startsWith("right")) continue;
        const positions:
          | THREE.BufferAttribute
          | THREE.InterleavedBufferAttribute =
          part.geometry.getAttribute("position");
        const index: THREE.BufferAttribute = part.geometry.getIndex()!;
        // Human's frame and the canonical frame differ by (x, y, z) -> (z, y, x).
        function corner(i: number): THREE.Vector3 {
          return new THREE.Vector3(
            positions.getZ(i) + joint.position[0],
            positions.getY(i) + joint.position[1],
            positions.getX(i) + joint.position[2],
          );
        }
        const triangles: THREE.Triangle[] = [];
        for (let i: number = 0; i < index.count; i += 3)
          triangles.push(
            new THREE.Triangle(
              corner(index.getX(i)),
              corner(index.getX(i + 1)),
              corner(index.getX(i + 2)),
            ),
          );
        meshes.push({ joint: joint.bone, carrier: joint.carrier, triangles });
      }
      drawing.dispose();

      const worst: Record<ColliderCasesWorstEntry, IWorst> = {
        vertex: { value: 0, where: "none" },
        band: { value: 0, where: "none" },
        face: { value: 0, where: "none" },
        digit: { value: 0, where: "none" },
      };
      function note(slot: IWorst, value: number, where: string): void {
        if (value > slot.value) {
          slot.value = value;
          slot.where = where;
        }
      }
      const left: IAutoMoviePhysicalSegment[] = segments.filter(
        (segment: IAutoMoviePhysicalSegment): boolean =>
          !segment.bone.startsWith("right"),
      );
      const placed = new Map(left.map((segment: IAutoMoviePhysicalSegment) => [
        segment.bone,
        segment.shapes.map((shape: IAutoMoviePhysicalShape) =>
          AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(shape)(segment.neutral)),
      ] as const));
      function hulled(segment: IAutoMoviePhysicalSegment): boolean {
        return segment.shapes.every(
          (shape: IAutoMoviePhysicalShape): boolean => shape.kind === "hull",
        );
      }

      // The drawing against its colliders.
      for (const mesh of meshes) {
        const carrier: IAutoMoviePhysicalSegment | undefined = left.find(
          (s: IAutoMoviePhysicalSegment): boolean => s.bone === mesh.carrier,
        );
        if (carrier === undefined)
          throw new Error(`The drawn ${mesh.joint} has no collider segment`);
        const segment: IAutoMoviePhysicalSegment = carrier;
        const distances: readonly AutoMovieGeometryPhysics.SegmentDistance[] =
          placed.get(segment.bone)!;
        function off(p: THREE.Vector3): number {
          return Math.min(
            ...distances.map(
              (distance: AutoMovieGeometryPhysics.SegmentDistance): number =>
                Math.abs(distance(p, p)),
            ),
          );
        }
        function proud(p: THREE.Vector3): number {
          return Math.max(
            0,
            Math.min(
              ...distances.map(
                (distance: AutoMovieGeometryPhysics.SegmentDistance): number =>
                  distance(p, p),
              ),
            ),
          );
        }
        for (const triangle of mesh.triangles) {
          const corners: THREE.Vector3[] = [triangle.a, triangle.b, triangle.c];
          for (const p of corners)
            if (hulled(segment)) note(worst.vertex, off(p), mesh.joint);
            else note(worst.digit, proud(p), mesh.joint);
          if (!hulled(segment)) continue;
          corners.forEach((p: THREE.Vector3, i: number): void => {
            note(
              worst.band,
              off(p.clone().lerp(corners[(i + 1) % 3]!, 0.5)),
              mesh.joint,
            );
          });
          note(
            worst.band,
            off(triangle.getMidpoint(new THREE.Vector3())),
            mesh.joint,
          );
        }
      }

      // The colliders against the drawing.
      const every: THREE.Triangle[] = meshes.flatMap(
        (mesh: IMesh): THREE.Triangle[] => mesh.triangles,
      );
      for (const segment of left) {
        const own: THREE.Triangle[] = meshes
          .filter((mesh: IMesh): boolean => mesh.carrier === segment.bone)
          .flatMap((mesh: IMesh): THREE.Triangle[] => mesh.triangles);
        const hulls: readonly (AutoMovieGeometryPhysics.SegmentDistance | undefined)[] =
          placed.get(segment.bone)!.map((distance, index) =>
            segment.shapes[index]!.kind === "hull" ? distance : undefined,
          );
        for (const [index, shape] of segment.shapes.entries())
          for (const p of samples(segment.neutral, shape, (
            point,
            normal,
          ): boolean =>
            colliderCaseExterior(hulls, index, point, normal, PRECISION)))
            if (shape.kind === "hull")
              note(worst.face, colliderCaseNearest(p, own), shape.id);
            else if (!colliderCaseInside(p, every))
              note(worst.digit, colliderCaseNearest(p, every), segment.bone);
      }

      function verdict(
        label: string,
        slot: IWorst,
        bound: number,
      ): IMotionCaptureCase.IVerdict {
        return {
          name: label,
          passed: slot.value <= bound,
          detail: `${(slot.value * 1000).toFixed(3)} mm at ${slot.where}`,
        };
      }
      yield {
        name: caseName,
        times: [{ time: 0, label: "rest" }],
        performers: [
          {
            id: "a",
            body: { id: subject.id, bones },
            pose: () => ({ posed }),
          },
        ],
        diagnostics: found,
        verdicts: [
          verdict(
            "every drawn vertex of a hull segment lies on its collider within 0.010 mm",
            worst.vertex,
            PRECISION,
          ),
          verdict(
            "every drawn band lies within 3 mm of its hull collider",
            worst.band,
            FIDELITY,
          ),
          verdict(
            "every hull collider face lies within 3 mm of its drawn mesh",
            worst.face,
            FIDELITY,
          ),
          verdict(
            "every phalanx capsule and its drawn finger lie within 3 mm of each other",
            worst.digit,
            FIDELITY,
          ),
        ],
      };
    } catch (error) {
      yield {
        name: caseName,
        times: [],
        performers: [],
        verdicts: [{ name: "planned", passed: false, detail: String(error) }],
        diagnostics: [...found, ...(error instanceof AggregateError ? error.errors : [])],
      };
    } finally {
      compiler.close();
    }
  }
}

type ColliderCasesWorstEntry = "vertex" | "band" | "face" | "digit";

interface IMesh {
  joint: string;
  carrier: string;
  triangles: THREE.Triangle[];
}

interface IWorst {
  value: number;
  where: string;
}

const PRECISION: number = 1e-5;
const FIDELITY: number = 3e-3;

function samples(
  pose: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape,
  exposed: (point: IAutoMovieVector3, normal: IAutoMovieVector3) => boolean,
): THREE.Vector3[] {
  const centre: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    pose.position,
    AutoMovieGeometryQuaternion.rotateVector(
      pose.rotation,
      shape.transform.position,
    ),
  );
  const rotation = AutoMovieGeometryQuaternion.multiply(
    pose.rotation,
    shape.transform.rotation,
  );
  const out: THREE.Vector3[] = [];
  function push(local: IAutoMovieVector3, normal?: IAutoMovieVector3): void {
    const p: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
      centre,
      AutoMovieGeometryQuaternion.rotateVector(rotation, local),
    );
    if (normal === undefined || exposed(p, normal))
      out.push(new THREE.Vector3(p.x, p.y, p.z));
  }
  if (shape.kind === "hull") {
    for (const face of AutoMovieGeometryPhysicalHullFaces.build(shape.points)
      .faces) {
      const normal: IAutoMovieVector3 =
        AutoMovieGeometryQuaternion.rotateVector(rotation, face.normal);
      let middle: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const p of face.loop)
        middle = AutoMovieGeometryVector3.add(
          middle,
          AutoMovieGeometryVector3.scale(p, 1 / face.loop.length),
        );
      push(middle, normal);
      face.loop.forEach((p: IAutoMovieVector3, i: number): void => {
        const q: IAutoMovieVector3 = face.loop[(i + 1) % face.loop.length]!;
        for (let a: number = 1; a <= 4; a++)
          for (let b: number = 0; b <= a; b++) {
            const wp: number = (a - b) / 4;
            const wq: number = b / 4;
            push(
              AutoMovieGeometryVector3.add(
                AutoMovieGeometryVector3.scale(middle, 1 - wp - wq),
                AutoMovieGeometryVector3.add(
                  AutoMovieGeometryVector3.scale(p, wp),
                  AutoMovieGeometryVector3.scale(q, wq),
                ),
              ),
              normal,
            );
          }
      });
    }
    return out;
  }
  if (shape.kind !== "capsule")
    throw new Error(`A ${shape.kind} collider is not sampled here`);
  const { radius, halfLength } = shape;
  for (let i: number = 0; i <= 24; i++) {
    const latitude: number = -Math.PI / 2 + (Math.PI * i) / 24;
    for (let k: number = 0; k < 16; k++) {
      const longitude: number = (2 * Math.PI * k) / 16;
      push({
        x: Math.cos(latitude) * Math.cos(longitude) * radius,
        y: Math.sign(latitude) * halfLength + Math.sin(latitude) * radius,
        z: Math.cos(latitude) * Math.sin(longitude) * radius,
      });
    }
  }
  for (let i: number = 1; i < 8; i++)
    for (let k: number = 0; k < 16; k++) {
      const longitude: number = (2 * Math.PI * k) / 16;
      push({
        x: Math.cos(longitude) * radius,
        y: -halfLength + (2 * halfLength * i) / 8,
        z: Math.sin(longitude) * radius,
      });
    }
  return out;
}
