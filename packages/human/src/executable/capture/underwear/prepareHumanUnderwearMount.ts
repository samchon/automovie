import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import * as THREE from "three";

import { takeHumanProduct } from "../../takeHumanProduct";
import { listHumanBodyPieces } from "../listHumanBodyPieces";
import { prepareHumanDrawSource } from "../prepareHumanDrawSource";
import type { IHumanUnderwearDraw } from "./IHumanUnderwearDraw";
import type { IHumanUnderwearMount } from "./IHumanUnderwearMount";
import type { IHumanUnderwearRegion } from "./IHumanUnderwearRegion";
import { describeHumanGarmentCoverage } from "./describeHumanGarmentCoverage";
import { fitHumanUnderwear } from "./fitHumanUnderwear";

/**
 * Bind fitted layers to posed skin, including corrective morphs. Test the
 * actual float32 draw buffers against that pose. A pose that leaves skin bare
 * or strains the cloth is drawn as it is, and its report names the faults. Only
 * where a layer has no place on the pose both stay hidden: the message then
 * names the reason, and the report is the cause of the error.
 *
 * The garments are cut and fitted once, to the rest shape the instance has
 * when they are mounted. A later change of that shape leaves them hidden.
 */
export function prepareHumanUnderwearMount(
  skin: IAutoMovieHumanPreparedSkin,
  instance: IAutoMovieRenderModelInstance,
  choice: IAutoMovieHumanUnderwear,
  readSource = prepareHumanDrawSource(),
  compiler?: AutoMovieCompiler,
  required: boolean = false,
): IHumanUnderwearMount {
  const body: THREE.Object3D | undefined = instance.model.parts.get("body");
  if (!(body instanceof
    THREE.SkinnedMesh))
    throw new Error("Missing skinned wearer.");
  const revision: number = instance.shapeRevision;
  // Separate physical meshes are rigidly bound and have no morph splits.
  // Their source indices must still describe exactly the drawn triangles.
  const surfaces = skin.model.rig?.rig.links.flatMap(({ solids }) => solids.flatMap((solid) => {
    if (solid.kind !== "mesh") return [];
    const part = instance.model.parts.get(solid.id);
    if (!(part instanceof THREE.SkinnedMesh))
      throw new Error(`Missing garment obstacle ${solid.id}.`);
    return [{ solid, part, points: new Float64Array(solid.positions.length) }];
  })) ?? [];
  const obstacles = surfaces.length
    ? new Map(surfaces.map(({ solid, points }) => [solid.id, points])) : undefined;
  const fit: IAutoMovieGarmentStretchFit = takeHumanProduct(
    "the fitted sports set", fitHumanUnderwear(skin, choice, compiler), required,
  );
  const posed: Float64Array = new Float64Array(skin.coordinates.length);
  const pieces: THREE.SkinnedMesh[] = listHumanBodyPieces(body).filter(
    (part: THREE.Object3D): part is THREE.SkinnedMesh => part instanceof THREE.SkinnedMesh,
  );
  // Render may split a source row across more than one morph region.
  // Inspect every drawn copy instead of choosing whichever was visited last.
  const regions: IHumanUnderwearRegion[] = pieces.map((
    part: THREE.SkinnedMesh,
  ): IHumanUnderwearRegion => {
    const source: unknown = readSource(part.geometry);
    const count: number = part.geometry.getAttribute("position").count;
    if (
      source !== undefined && (!(source instanceof Int32Array) || source.length !== count)
    )
      throw new Error("Invalid garment region mapping.");
    return { part, source, count };
  });
  const draws: IHumanUnderwearDraw[] = fit.layers.map((
    layer: IAutoMovieGarmentStretchFit.ILayer,
  ): IHumanUnderwearDraw => {
    const { r, g, b } = layer.color;
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setIndex([...layer.indices]);
    const attribute: THREE.Float32BufferAttribute =
      new THREE.Float32BufferAttribute(layer.positions, 3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("position", attribute);
    const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      color: new THREE.Color(r, g, b), roughness: 0.88, side: THREE.DoubleSide,
    }));
    mesh.name = "underwear." + layer.name;
    mesh.visible = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { layer, mesh, attribute };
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
  return {
    update(): IAutoMovieGarmentStretchFit.IReport {
      for (const { mesh } of draws) mesh.visible = false;
      if (instance.shapeRevision !== revision)
        throw new Error("Changed garment rest shape.");
      // An uncovered part can obstruct a witness. Read the complete surface
      // once and use that same snapshot for both interpolation and inspection.
      posed.fill(NaN);
      let written: number = 0;
      for (const { part, source, count } of regions) {
        if (!part.matrixWorld.equals(instance.model.object.matrixWorld) ||
            part.geometry.getAttribute("position").count !== count ||
            readSource(part.geometry) !== source)
          throw new Error("Changed garment skin region.");
        for (let i: number = 0; i < count; ++i) {
          const offset: number = 3 * (source?.[i] ?? i);
          if (offset < 0 || offset >= posed.length)
            throw new Error("Invalid garment source vertex.");
          part.getVertexPosition(i, point);
          if (
            !Number.isFinite(point.x) || !Number.isFinite(point.y) || !Number.isFinite(point.z)
          )
            throw new Error("Nonfinite garment skin vertex.");
          if (Number.isNaN(posed[offset])) {
            point.toArray(posed, offset);
            written += 3;
          } else if (posed[offset] !== point.x || posed[offset + 1] !== point.y ||
                     posed[offset + 2] !== point.z)
            throw new Error("Divergent garment skin copies at vertex " + offset / 3);
        }
      }
      if (written !== posed.length)
        throw new Error("Missing garment vertex binding.");
      for (const [i, { layer, mesh, attribute }] of draws.entries()) {
        const { index, drawRange } = mesh.geometry;
        if (mesh.parent !== instance.model.object ||
            !mesh.matrixWorld.equals(instance.model.object.matrixWorld) ||
            mesh.geometry.getAttribute("position") !== attribute || attribute.array !== layers[i] ||
            attribute.itemSize !== 3 || attribute.normalized ||
            index === null || index.count !== layer.indices.length ||
            drawRange.start !== 0 || !(drawRange.count >= index.count))
          throw new Error("Invalid garment draw binding.");
        for (let j: number = 0; j < index.count; ++j)
          if (index.getX(j) !== layer.indices[j])
            throw new Error("Changed garment triangle.");
      }
      for (const { solid, part, points } of surfaces) {
        const { index } = part.geometry;
        if (instance.model.parts.get(solid.id) !== part || !part.parent ||
            !part.matrixWorld.equals(instance.model.object.matrixWorld) ||
            part.geometry.getAttribute("position").count * 3 !== points.length ||
            !index || index.count !== solid.indices.length)
          throw new Error(`Changed garment obstacle ${solid.id}.`);
        for (let i = 0; i < index.count; ++i)
          if (index.getX(i) !== solid.indices[i])
            throw new Error(`Changed garment obstacle triangle on ${solid.id}.`);
        for (let i = 0; i < points.length; i += 3)
          part.getVertexPosition(i / 3, point).toArray(points, i);
      }
      const report: IAutoMovieGarmentStretchFit.IReport = fit.update(posed, layers, false, obstacles);
      if (!report.success) {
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
      for (const { mesh } of draws) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
