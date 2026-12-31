import type {
  IAutoMovieGeometry,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import type { IModelForm } from "../model-form/IModelForm";
import { roundCounts } from "../primitive-meshing/roundCounts";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";

/**
 * Extract the positive-area physical triangles of one named face across a sibling
 * occurrence's parts, transformed into the target mounting link frame (#8832).
 *
 * Supports keyed extrusion face groups (preserving trimmed holes), box faces
 * (`"front"`, `"back"`, `"left"`, `"right"`, `"top"`, `"bottom"`), cylinder faces
 * (`"side"`, `"top"`, `"bottom"`), and unkeyed mesh `"front"`/`"back"` caps.
 */
export function extractPartFaceTriangles(
  parts: readonly {
    readonly geometry: IAutoMovieGeometry;
    readonly frameInLink: IAutoMovieTransform;
    readonly faceGroups?: readonly IModelForm.IFaceGroup[];
  }[],
  rootToMount: IAutoMovieTransform,
  face: string,
): {
  readonly p0: IAutoMovieVector3;
  readonly p1: IAutoMovieVector3;
  readonly p2: IAutoMovieVector3;
}[] {
  const out: {
    readonly p0: IAutoMovieVector3;
    readonly p1: IAutoMovieVector3;
    readonly p2: IAutoMovieVector3;
  }[] = [];

  for (let pIdx: number = 0; pIdx < parts.length; ++pIdx) {
    const part = parts[pIdx]!;
    const frame: IAutoMovieTransform = compose(rootToMount, part.frameInLink);
    const toLink = preparePoint({ position: frame.translation, rotation: frame.rotation });
    const pushLocalTri = (
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      c: IAutoMovieVector3,
    ): void => {
      out.push({ p0: toLink(a), p1: toLink(b), p2: toLink(c) });
    };

    if (part.geometry.type === "primitive") {
      const shape = part.geometry.shape;
      if (shape.type === "box") {
        const hx: number = shape.width * 0.5;
        const hy: number = shape.height * 0.5;
        const hz: number = shape.depth * 0.5;
        switch (face) {
          case "front":
            pushLocalTri({ x: -hx, y: -hy, z: hz }, { x: hx, y: -hy, z: hz }, { x: hx, y: hy, z: hz });
            pushLocalTri({ x: -hx, y: -hy, z: hz }, { x: hx, y: hy, z: hz }, { x: -hx, y: hy, z: hz });
            break;
          case "back":
            pushLocalTri({ x: hx, y: -hy, z: -hz }, { x: -hx, y: -hy, z: -hz }, { x: -hx, y: hy, z: -hz });
            pushLocalTri({ x: hx, y: -hy, z: -hz }, { x: -hx, y: hy, z: -hz }, { x: hx, y: hy, z: -hz });
            break;
          case "right":
            pushLocalTri({ x: hx, y: -hy, z: hz }, { x: hx, y: -hy, z: -hz }, { x: hx, y: hy, z: -hz });
            pushLocalTri({ x: hx, y: -hy, z: hz }, { x: hx, y: hy, z: -hz }, { x: hx, y: hy, z: hz });
            break;
          case "left":
            pushLocalTri({ x: -hx, y: -hy, z: -hz }, { x: -hx, y: -hy, z: hz }, { x: -hx, y: hy, z: hz });
            pushLocalTri({ x: -hx, y: -hy, z: -hz }, { x: -hx, y: hy, z: hz }, { x: -hx, y: hy, z: -hz });
            break;
          case "top":
            pushLocalTri({ x: -hx, y: hy, z: hz }, { x: hx, y: hy, z: hz }, { x: hx, y: hy, z: -hz });
            pushLocalTri({ x: -hx, y: hy, z: hz }, { x: hx, y: hy, z: -hz }, { x: -hx, y: hy, z: -hz });
            break;
          case "bottom":
            pushLocalTri({ x: -hx, y: -hy, z: -hz }, { x: hx, y: -hy, z: -hz }, { x: hx, y: -hy, z: hz });
            pushLocalTri({ x: -hx, y: -hy, z: -hz }, { x: hx, y: -hy, z: hz }, { x: -hx, y: -hy, z: hz });
            break;
          default:
            break;
        }
      } else if (shape.type === "cylinder") {
        const r: number = shape.radius;
        const halfH: number = shape.height * 0.5;
        const sides: number = roundCounts(shape).sides;
        if (face === "side") {
          for (let i: number = 0; i < sides; ++i) {
            const t0: number = (2 * Math.PI * i) / sides;
            const t1: number = (2 * Math.PI * ((i + 1) % sides)) / sides;
            const x0: number = r * cosBinary64(t0);
            const z0: number = r * sinBinary64(t0);
            const x1: number = r * cosBinary64(t1);
            const z1: number = r * sinBinary64(t1);
            const b0: IAutoMovieVector3 = { x: x0, y: -halfH, z: z0 };
            const u0: IAutoMovieVector3 = { x: x0, y: halfH, z: z0 };
            const b1: IAutoMovieVector3 = { x: x1, y: -halfH, z: z1 };
            const u1: IAutoMovieVector3 = { x: x1, y: halfH, z: z1 };
            pushLocalTri(b0, u0, b1);
            pushLocalTri(b1, u0, u1);
          }
        } else if (face === "top") {
          const center: IAutoMovieVector3 = { x: 0, y: halfH, z: 0 };
          for (let i: number = 0; i < sides; ++i) {
            const t0: number = (2 * Math.PI * i) / sides;
            const t1: number = (2 * Math.PI * ((i + 1) % sides)) / sides;
            pushLocalTri(
              center,
              { x: r * cosBinary64(t1), y: halfH, z: r * sinBinary64(t1) },
              { x: r * cosBinary64(t0), y: halfH, z: r * sinBinary64(t0) },
            );
          }
        } else if (face === "bottom") {
          const center: IAutoMovieVector3 = { x: 0, y: -halfH, z: 0 };
          for (let i: number = 0; i < sides; ++i) {
            const t0: number = (2 * Math.PI * i) / sides;
            const t1: number = (2 * Math.PI * ((i + 1) % sides)) / sides;
            pushLocalTri(
              center,
              { x: r * cosBinary64(t0), y: -halfH, z: r * sinBinary64(t0) },
              { x: r * cosBinary64(t1), y: -halfH, z: r * sinBinary64(t1) },
            );
          }
        }
      }
      continue;
    }

    if (part.geometry.type !== "mesh") continue;
    const mesh = part.geometry.mesh;
    const pos = mesh.positions;
    const idx = mesh.indices;
    if (!idx || idx.length < 3) continue;

    const readV = (vi: number): IAutoMovieVector3 => ({
      x: pos[3 * vi]!,
      y: pos[3 * vi + 1]!,
      z: pos[3 * vi + 2]!,
    });

    if (part.faceGroups && part.faceGroups.length > 0) {
      for (const grp of part.faceGroups) {
        if (grp.face !== face) continue;
        const end: number = Math.min(idx.length, grp.start + grp.count);
        for (let k: number = grp.start; k + 2 < end; k += 3) {
          pushLocalTri(readV(idx[k]!), readV(idx[k + 1]!), readV(idx[k + 2]!));
        }
      }
    } else if (mesh.normals && (face === "front" || face === "back")) {
      const wantPos: boolean = face === "front";
      for (let k: number = 0; k + 2 < idx.length; k += 3) {
        const i0: number = idx[k]!;
        const nz: number = mesh.normals[3 * i0 + 2]!;
        if (wantPos ? nz > 0.5 : nz < -0.5) {
          pushLocalTri(readV(i0), readV(idx[k + 1]!), readV(idx[k + 2]!));
        }
      }
    }
  }

  return out;
}
