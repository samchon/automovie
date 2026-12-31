import type { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryMeshCrossingQuery,
  AutoMovieGeometryMeshInspectionOperations,
} from "@automovie/geometry";
import type { IAutoMovieHumanPreparedSkin, IAutoMovieHumanUnderwear } from "@automovie/interface";
import { AutoMovieRenderPreparedModel, type IAutoMovieRenderModelInstance } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";

import { prepareHumanUnderwearMount } from "../../../executable/capture/underwear/prepareHumanUnderwearMount";

export const CHOICE = { bottom: "boxerBriefs", top: "bra", color: "#124155" } as const;
export const PIECES: readonly string[] = ["underwear.bra", "underwear.boxerBriefs"];

export function surfaces(instance: IAutoMovieRenderModelInstance): THREE.Mesh[] {
  const body: THREE.Object3D | undefined = instance.model.parts.get("body");
  assert.ok(body instanceof THREE.Mesh);
  return [body, ...body.children.filter(
    (child: THREE.Object3D): child is THREE.Mesh =>
      child instanceof THREE.Mesh && child.userData.automovieMorphRegion === true,
  )];
}

/** Separate strict edge contacts from face pairs. Draw rows are not the solver's particle ids. */
export function prepareDrawInspection(model: THREE.Object3D) {
  const layers = PIECES.map((name) => {
    const layer = model.getObjectByName(name);
    assert.ok(layer instanceof THREE.Mesh);
    const positions: Float32Array = layer.geometry.getAttribute("position").array;
    const rest = positions.slice();
    const indices: number[] = Array.from(layer.geometry.index!.array);
    let vertices: readonly number[] = [];
    let measure: ReturnType<typeof AutoMovieGeometryMeshCrossingQuery.prepareSelf> | undefined;
    return () => {
      measure ??= AutoMovieGeometryMeshCrossingQuery.prepareSelf(
        { positions: rest, indices, uvs: null, normals: null, skin: null },
        (rows) => { vertices = rows; },
      );
      const { crossings } = measure(positions);
      const pair = crossings.find(({ coplanar }) => !coplanar);
      const corners = (face: number) => indices.slice(3 * face, 3 * face + 3)
        .map((row) => [row, vertices[row], ...positions.subarray(3 * row, 3 * row + 3)]);
      const edges = new Set<string>();
      const welded = new Set<string>();
      const witnesses: {
        from: number;
        other: number;
        source: number[];
        face: number[];
        edge: number[];
        point: readonly number[];
        shares: readonly number[];
        rowsAtRest: number[][];
        drawn: number[][][];
      }[] = [];
      let transverse = 0;
      const corner = (row: number): number[] => Array.from(positions.subarray(3 * row, 3 * row + 3));
      function countEdges(from: number, other: number): void {
        const source = indices.slice(3 * from, 3 * from + 3);
        const face = indices.slice(3 * other, 3 * other + 3);
        const triangle = face.map(corner);
        for (let i = 0; i < 3; ++i) {
          const a = source[i]!;
          const b = source[(i + 1) % 3]!;
          const hit = AutoMovieGeometryMeshInspectionOperations.readSegmentPiercing(corner(a), corner(b), triangle);
          if (!hit) continue;
          const u = vertices[a]!;
          const v = vertices[b]!;
          edges.add([Math.min(a, b), Math.max(a, b), other].join("/"));
          welded.add([Math.min(u, v), Math.max(u, v), other].join("/"));
          if (!witnesses.length) witnesses.push({
            from, other, source, face, edge: [a, b], point: hit.point, shares: hit.shares,
            rowsAtRest: [[u, v], face.map((row) => vertices[row]!)], drawn: [source.map(corner), triangle],
          });
        }
      }
      for (const { triangle, other, coplanar } of crossings) {
        if (coplanar) continue;
        ++transverse;
        countEdges(triangle, other);
        countEdges(other, triangle);
      }
      return {
        name, visible: layer.visible, transverse, coplanar: crossings.length - transverse,
        pair, ...(pair && { vertices: [corners(pair.triangle), corners(pair.other)] }),
        drawEdges: edges.size, edgesWeldedAtRest: welded.size, first: witnesses[0],
      };
    };
  });
  return () => {
    const start = performance.now();
    const draws = layers.map((read) => read());
    return { draws, inspectDrawMs: performance.now() - start };
  };
}

/** Expect that a choice never shows a layer on a skin. */
export function refuse(
  skin: IAutoMovieHumanPreparedSkin,
  choice: IAutoMovieHumanUnderwear,
  reason: RegExp,
  compiler?: AutoMovieCompiler,
): void {
  const template = AutoMovieRenderPreparedModel.prepare(skin.model);
  const instance = template.instantiate();
  try {
    assert.throws(() => prepareHumanUnderwearMount(skin, instance, choice, undefined, compiler).update(), reason);
    instance.model.object.traverse(({ name, visible }) =>
      assert.ok(!name.startsWith("underwear.") || !visible));
  } finally {
    instance.dispose();
    template.dispose();
  }
}
