import type { IAutoMovieHumanPreparedSkin, IAutoMovieMesh } from "@automovie/interface";
import type { IAutoMovieRenderDrawScene, IAutoMovieRenderDrawSubject } from "@automovie/render";
import * as THREE from "three";

import { longestHumanShapeEdge } from "./longestHumanShapeEdge";
import { tellHumanSkinStage } from "./tellHumanSkinStage";

type Reader = (skin: IAutoMovieHumanPreparedSkin) => void;

/**
 * Follow long sides from the restored skin through the display's mesh
 * partitions. The final points come from the renderer's CPU pose, before
 * rasterization. The GPU result still needs inspection in the picture.
 */
export function inspectHumanShapeEdges(
  id: string,
  subject: (read: Reader) => IAutoMovieRenderDrawSubject,
): IAutoMovieRenderDrawSubject {
  return {
    create: async (): Promise<IAutoMovieRenderDrawScene> => {
      const report = (stage: string): void => tellHumanSkinStage(id, stage);
      const scene = await subject((skin) => {
        report(inspectHumanShapeEdges.restored("body", skin.bodyMesh, (v) => skin.owners[skin.coordinates[3 * v]!] ?? "unaddressed"));
        for (const { name, mesh } of skin.mouthMeshes) report(inspectHumanShapeEdges.restored(name, mesh));
      }).create();
      return {
        ...scene,
        seek: async (seconds): Promise<void> => {
          await scene.seek(seconds);
          scene.scene.updateMatrixWorld(true);
          scene.scene.traverseVisible((object) => {
            if (object instanceof THREE.Mesh)
              report(`${seconds}s ${inspectHumanShapeEdges.placed(object)}`);
          });
        },
      };
    },
  };
}

function point(positions: ArrayLike<number>, vertex: number): string {
  const i: number = 3 * vertex;
  return `(${positions[i]},${positions[i + 1]},${positions[i + 2]})`;
}

export namespace inspectHumanShapeEdges {
  /** Report all stored weight sums, including those of separately bound mouth pieces. */
  export function restored(name: string, { positions, indices, skin }: IAutoMovieMesh, owner?: (v: number) => string): string {
    const edge = longestHumanShapeEdge(positions, indices);
    if (!edge) return `restored ${name} empty`;
    const stride: number = skin?.influences ?? 4;
    if (skin && (!Number.isInteger(stride) || stride <= 0 ||
      skin.weights.length !== stride * (positions.length / 3) || skin.boneIndices.length !== skin.weights.length))
      throw new RangeError(`Invalid weight rows for ${name}.`);
    let least: number = Infinity;
    let most: number = -Infinity;
    if (skin) {
      for (let i: number = 0; i < skin.weights.length; i += stride) {
        let sum: number = 0;
        for (let k: number = 0; k < stride; ++k) sum += skin.weights[i + k]!;
        least = Math.min(least, sum);
        most = Math.max(most, sum);
      }
    }
    function end(v: number): string {
      const weights: string[] = [];
      if (skin) for (let k: number = 0; k < stride; ++k) {
        const i: number = stride * v + k;
        if (skin.weights[i]) weights.push(`${skin.joints[skin.boneIndices[i]!]}=${skin.weights[i]}`);
      }
      return `${owner?.(v) ?? name}[${v}]${point(positions, v)} ${weights.join(",")}`;
    }
    const sums: string = skin ? `sum[${least},${most}]` : "rigid";
    return `restored ${name} ${sums} longest ${edge.length} m ${end(edge.from)} to ${end(edge.to)}`;
  }

  /** Read both ends of a posed edge at the same split indices before deformation. */
  export function placed(mesh: THREE.Mesh): string {
    const geometry = mesh.geometry;
    const attribute = geometry.getAttribute("position");
    const weights = geometry.getAttribute("skinWeight");
    const vertices: number = attribute.count;
    const rest = new Float64Array(3 * vertices);
    const posed = new Float64Array(3 * vertices);
    const p = new THREE.Vector3();
    for (let i: number = 0; i < vertices; ++i) {
      p.fromBufferAttribute(attribute, i).toArray(rest, 3 * i);
      mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld).toArray(posed, 3 * i);
    }
    const indices = geometry.index?.array ?? null;
    const before = longestHumanShapeEdge(rest, indices);
    const after = longestHumanShapeEdge(posed, indices);
    const label: string = mesh.name || mesh.parent?.name || mesh.type;
    if (!before || !after) return `split ${label} empty`;
    function end(v: number): string {
      // Other influences can be in a texture. The four attributes alone
      // cannot establish the total weight at this split vertex.
      const row: string = weights
        ? [weights.getX(v), weights.getY(v), weights.getZ(v), weights.getW(v)].join(",")
        : "rigid";
      return `[${v}] ${point(rest, v)} attributes[${row}] to world ${point(posed, v)}`;
    }
    return `split ${label} longest ${before.length} m, CPU posed ${after.length} m ${end(after.from)} and ${end(after.to)}`;
  }
}
