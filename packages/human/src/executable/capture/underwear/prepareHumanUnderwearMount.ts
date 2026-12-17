import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import * as THREE from "three";

import { AutoMovieHumanGarmentWearer } from "../../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { prepareHumanDrawSource } from "../prepareHumanDrawSource";
import type { IHumanUnderwearDraw } from "./IHumanUnderwearDraw";
import type { IHumanUnderwearMount } from "./IHumanUnderwearMount";
import type { IHumanUnderwearRegion } from "./IHumanUnderwearRegion";
import { describeHumanGarmentCoverage } from "./describeHumanGarmentCoverage";

/**
 * Bind fitted layers to posed skin, including corrective morphs. Test the
 * actual float32 draw buffers against that pose before revealing either
 * layer. A rejected pose leaves both hidden, names its failed evidence in
 * the message and attaches its measurements to the error as the cause.
 */
export function prepareHumanUnderwearMount(
  skin: IAutoMovieHumanPreparedSkin,
  instance: IAutoMovieRenderModelInstance,
  choice: IAutoMovieHumanUnderwear,
  readSource = prepareHumanDrawSource(),
): IHumanUnderwearMount {
  const body: THREE.Object3D | undefined = instance.model.parts.get("body");
  if (!(body instanceof
    THREE.SkinnedMesh))
    throw new Error("Missing skinned wearer.");
  const binding: AutoMovieHumanGarmentWearer.Result<AutoMovieHumanGarmentWearer.IBinding> =
    AutoMovieHumanGarmentWearer.prepare(skin);
  if (!binding.success)
    throw new Error("Expected indexed wearer surface.", { cause: binding.errors });
  const wearer: IAutoMovieGarmentWearer = binding.value.neutral;
  const { shells, update: updatePose }: AutoMovieArchetypeUnderwear.IPose =
    AutoMovieArchetypeUnderwear.preparePose(wearer, choice);
  const posed: Float64Array = new Float64Array(wearer.positions.length);
  const pieces: THREE.SkinnedMesh[] = [body, ...body.children].filter(
    (part: THREE.Object3D): part is THREE.SkinnedMesh => part instanceof THREE.SkinnedMesh &&
      (part === body || part.userData.automovieMorphRegion === true),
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
  const draws: IHumanUnderwearDraw[] = shells.map((
    shell: AutoMovieArchetypeUnderwear.IShell,
  ): IHumanUnderwearDraw => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setIndex(shell.indices);
    const attribute: THREE.Float32BufferAttribute =
      new THREE.Float32BufferAttribute(shell.positions, 3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("position", attribute);
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(shell.colors, 3));
    const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.88, side: THREE.DoubleSide,
    }));
    mesh.name = "underwear." + shell.name;
    mesh.visible = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { shell, mesh, attribute };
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
    update(): void {
      for (const { mesh } of draws) mesh.visible = false;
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
      for (const [layer, { shell, mesh, attribute }] of draws.entries()) {
        const { index, drawRange } = mesh.geometry;
        if (mesh.parent !== instance.model.object ||
            !mesh.matrixWorld.equals(instance.model.object.matrixWorld) ||
            mesh.geometry.getAttribute("position") !== attribute || attribute.array !== layers[layer] ||
            attribute.itemSize !== 3 || attribute.normalized ||
            index === null || index.count !== shell.indices.length ||
            drawRange.start !== 0 || !(drawRange.count >= index.count))
          throw new Error("Invalid garment draw binding.");
        for (let i: number = 0; i < index.count; ++i)
          if (index.getX(i) !== shell.indices[i])
            throw new Error("Changed garment triangle.");
      }
      const report: AutoMovieArchetypeUnderwear.ICoverageReport = updatePose(posed, layers);
      if (!report.success)
        throw new Error(`Garment coverage failed: ${describeHumanGarmentCoverage(report)}.`, { cause: report });
      for (const { mesh, attribute } of draws) {
        attribute.needsUpdate = true;
        mesh.geometry.computeVertexNormals();
        mesh.geometry.computeBoundingSphere();
      }
      for (const { mesh } of draws) mesh.visible = true;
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
