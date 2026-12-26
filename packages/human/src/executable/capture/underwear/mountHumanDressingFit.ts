import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import * as THREE from "three";

import { prepareHumanDrawSource } from "../prepareHumanDrawSource";
import type { IHumanUnderwearDraw } from "./IHumanUnderwearDraw";
import type { IHumanUnderwearMount } from "./IHumanUnderwearMount";
import type { IHumanUnderwearRegion } from "./IHumanUnderwearRegion";
import { describeHumanGarmentCoverage } from "./describeHumanGarmentCoverage";
import { prepareHumanWearerBinding } from "./prepareHumanWearerBinding";
import { releaseHumanOutfit } from "./releaseHumanOutfit";

// IEEE 754 binary32, the largest normal significand times the largest power
// of two in a position attribute. The fit itself reads the unrounded metres.
const DRAW_LIMIT = 3.4028234663852886e38;

/** Bind the drawn surfaces to one fit after checking that each physical part is present. */
export function mountHumanDressingFit(
  skin: IAutoMovieHumanPreparedSkin,
  instance: IAutoMovieRenderModelInstance,
  acquire: () => IAutoMovieGarmentStretchFit,
  readSource = prepareHumanDrawSource(),
  required: boolean = false,
): IHumanUnderwearMount {
  const binding = prepareHumanWearerBinding(skin, instance);
  const surfaces = binding.surfaces.map(({ solid, part }) => ({
    solid, part, points: new Float64Array(solid.positions.length),
  }));
  const obstacles = surfaces.length
    ? new Map(surfaces.map(({ solid, points }) => [solid.id, points])) : undefined;
  // Source order and the first occurrence of every row are fixed at binding.
  // Render may split a source across several morph regions or UV seams.
  const seen = new Uint8Array(skin.coordinates.length / 3);
  const regions: IHumanUnderwearRegion[] = binding.pieces.map((
    part: THREE.SkinnedMesh,
  ): IHumanUnderwearRegion => {
    const source: unknown = readSource(part.geometry);
    const count: number = part.geometry.getAttribute("position").count;
    if (
      source !== undefined && (!(source instanceof Int32Array) || source.length !== count)
    )
      throw new Error("Invalid garment region mapping.");
    const order = new Int32Array(count);
    for (let i = 0; i < count; ++i) {
      const row = source?.[i] ?? i;
      if (row < 0 || row >= seen.length)
        throw new Error("Invalid garment source vertex.");
      order[i] = seen[row] ? ~row : row;
      seen[row] = 1;
    }
    return { part, source, order };
  });
  if (seen.includes(0)) throw new Error("Missing garment vertex binding.");
  const fit: IAutoMovieGarmentStretchFit = acquire();
  const posed = new Float64Array(skin.coordinates.length);
  const draws: IHumanUnderwearDraw[] = fit.layers.map((
    layer: IAutoMovieGarmentStretchFit.ILayer,
  ): IHumanUnderwearDraw => {
    const { r, g, b } = layer.color;
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setIndex([...layer.indices]);
    const attribute: THREE.Float32BufferAttribute =
      new THREE.Float32BufferAttribute(layer.positions, 3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("position", attribute);
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(r, g, b), roughness: 0.88, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = "underwear." + layer.name;
    mesh.visible = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { layer, mesh, geometry, material, attribute };
  });
  const layers: readonly Float32Array[] = draws.map(
    ({ attribute }: IHumanUnderwearDraw): Float32Array => {
      if (!(attribute.array instanceof Float32Array))
        throw new Error("Expected Float32 garment positions.");
      return attribute.array;
    },
  );
  for (const { mesh } of draws) instance.model.object.add(mesh);
  const point: THREE.Vector3 = new THREE.Vector3();
  let disposed = false;
  function checkWearer(): void {
    if (disposed) throw new Error("Disposed garment mount.");
    binding.check();
  }
  return {
    checkWearer,
    update(): IAutoMovieGarmentStretchFit.IReport {
      for (const { mesh } of draws) mesh.visible = false;
      checkWearer();
      // An uncovered part can obstruct a witness. Read the complete surface
      // once and use that same snapshot for both interpolation and inspection.
      for (const { part, source, order } of regions) {
        if (!part.matrixWorld.equals(instance.model.object.matrixWorld) ||
            part.geometry.getAttribute("position").count !== order.length ||
            readSource(part.geometry) !== source)
          throw new Error("Changed garment skin region.");
        for (let i: number = 0; i < order.length; ++i) {
          const slot = order[i]!;
          const row = slot < 0 ? ~slot : slot;
          if (source && source[i] !== row) throw new Error("Changed garment source mapping.");
          const offset: number = 3 * row;
          read(part, i);
          if (slot >= 0) point.toArray(posed, offset);
          else if (posed[offset] !== point.x || posed[offset + 1] !== point.y ||
                     posed[offset + 2] !== point.z)
            throw new Error("Divergent garment skin copies at vertex " + offset / 3);
        }
      }
      for (const [i, { layer, mesh, geometry, attribute }] of draws.entries()) {
        const { index, drawRange } = geometry;
        if (mesh.parent === instance.model.object && mesh.geometry === geometry &&
            mesh.matrixWorld.equals(instance.model.object.matrixWorld) &&
            geometry.getAttribute("position") === attribute && attribute.array === layers[i] &&
            attribute.itemSize === 3 && !attribute.normalized &&
            index !== null && index.itemSize === 1 && !index.normalized && index.count === layer.indices.length &&
            drawRange.start === 0 && drawRange.count >= index.count) {
          for (let j: number = 0; j < index.count; ++j)
            if (index.getX(j) !== layer.indices[j])
              throw new Error("Changed garment triangle.");
        } else throw new Error("Invalid garment draw binding.");
      }
      for (const { solid, part, points } of surfaces) {
        const { index } = part.geometry;
        if (part.geometry.getAttribute("position").count * 3 !== points.length ||
            !index || index.count !== solid.indices.length)
          throw new Error(`Changed garment obstacle ${solid.id}.`);
        for (let i = 0; i < index.count; ++i)
          if (index.getX(i) !== solid.indices[i])
            throw new Error(`Changed garment obstacle triangle on ${solid.id}.`);
        for (let i = 0; i < points.length; i += 3)
          read(part, i / 3).toArray(points, i);
      }
      const report: IAutoMovieGarmentStretchFit.IReport = fit.update(posed, layers, false, obstacles);
      if (!report.success || report.findings?.length) {
        const faults: string = `Garment coverage failed: ${describeHumanGarmentCoverage(report) || "no reason supplied"}.`;
        // Without regions the pass ended early, and the layers still lie as in another pose.
        if (required || !report.regions.length) throw new Error(faults, { cause: report });
        console.error(faults);
      }
      for (const { mesh, attribute } of draws) {
        attribute.needsUpdate = true;
        mesh.geometry.computeVertexNormals();
        mesh.geometry.computeBoundingSphere();
      }
      for (const { mesh } of draws) mesh.visible = true;
      return report;
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      releaseHumanOutfit(draws.flatMap(({ mesh, geometry, material }) => [
        () => { mesh.removeFromParent(); },
        () => geometry.dispose(),
        () => material.dispose(),
      ]));
    },
  };

  function read(part: THREE.SkinnedMesh, row: number): THREE.Vector3 {
    part.getVertexPosition(row, point);
    if (Math.abs(point.x) <= DRAW_LIMIT && Math.abs(point.y) <= DRAW_LIMIT && Math.abs(point.z) <= DRAW_LIMIT)
      return point;
    throw new Error("Garment wearer vertex outside the draw range.");
  }
}
