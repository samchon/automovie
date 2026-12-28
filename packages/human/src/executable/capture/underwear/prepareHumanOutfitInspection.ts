import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import type { IAutoMovieGarmentStretchFit } from "@automovie/interface";
import { AutoMovieRenderInspection } from "@automovie/render";
import * as THREE from "three";

import type { IHumanCaptureFigure } from "../IHumanCaptureFigure";
import { describeHumanGarmentCoverage } from "./describeHumanGarmentCoverage";
import { prepareHumanWearerBinding } from "./prepareHumanWearerBinding";

/**
 * Keep the measured layers attached to their wearer through every inspection.
 *
 * A scene callback runs after pass and selection changes, before Three collects
 * visible objects. A callback on the garment would miss a hidden garment.
 */
export function prepareHumanOutfitInspection(
  { scene, root, instance, prepared, camera }: IHumanCaptureFigure,
  names: readonly string[],
  attachments?: ReadonlyMap<THREE.Mesh, THREE.Object3D | null>,
  checkWearer: () => void = prepareHumanWearerBinding(prepared, instance).check,
  additional: readonly { readonly name: string }[] = [],
  reference?: () => THREE.Mesh | undefined,
): {
  cover(report: IAutoMovieGarmentStretchFit.IReport | void, pose: string): void;
  check(): void;
  dispose(): void;
} {
  const model: THREE.Object3D = instance.model.object;
  const layers = names.map((name: string) => {
    const meshes: THREE.Object3D[] = model.children.filter((child) => child.name === name);
    const mesh: THREE.Object3D | undefined = meshes[0];
    if (meshes.length !== 1 || !(mesh instanceof THREE.Mesh))
      throw new Error(`Expected one attached surface for ${name}.`);
    const geometry: THREE.BufferGeometry = mesh.geometry;
    const position = geometry.getAttribute("position");
    const index: THREE.BufferAttribute | null = geometry.index;
    if (!(position instanceof THREE.BufferAttribute) || !position.count || !index?.count)
      throw new Error(`Missing triangles for ${name}.`);
    return {
      name, mesh, geometry, position, index, places: position.array, rows: index.array,
      version: position.version, triangles: index.version,
    };
  });
  const required = [...AutoMovieArchetypeUnderwear.COVERAGE.regions, ...additional];
  const bounds: THREE.Sphere = new THREE.Sphere();
  let shown: string | undefined;
  function verify(view: THREE.Camera): void {
    if (scene.onBeforeRender !== inspect) throw new Error("Changed outfit inspection callback.");
    checkWearer();
    if (shown === undefined || model.parent !== root || root.parent !== scene || !model.visible)
      throw new Error("The wearer no longer matches the fitted pose.");
    for (const { name, mesh, geometry, index, position, places, rows, version, triangles } of layers) {
      // The version alone cannot identify an attribute's backing array.
      const bound: boolean = mesh.parent === model && mesh.name === name &&
          mesh.matrixWorld.equals(model.matrixWorld) &&
          mesh.geometry === geometry && geometry.getAttribute("position") === position &&
          position.array === places && position.version === version &&
          position.itemSize === 3 && !position.normalized &&
          geometry.index === index && index.array === rows && index.version === triangles &&
          index.itemSize === 1 && !index.normalized &&
          geometry.drawRange.start === 0 && geometry.drawRange.count >= index.count;
      if (!bound) throw new Error(`Missing or changed layer ${name}.`);
      const original: THREE.Material | null = AutoMovieRenderInspection.visibleMaterial(mesh, view);
      if (!(original instanceof THREE.Material))
        throw new Error(`Hidden surface for ${name}.`);
      const material: THREE.Material = original.allowOverride ? scene.overrideMaterial ?? original : original;
      if (!(material instanceof THREE.Material) || !material.visible || !material.colorWrite ||
          !material.depthWrite || !material.depthTest || material.transparent || material.opacity !== 1 ||
          material.alphaTest !== 0 || material.alphaHash || material.side !== THREE.DoubleSide ||
          material.clippingPlanes?.length || ("wireframe" in material && material.wireframe) ||
          (material instanceof THREE.MeshPhysicalMaterial && material.transmission !== 0))
        throw new Error(`Expected an opaque, uncut surface for ${name}.`);
      // The mounted fit refreshes this sphere with each new position buffer.
      // Test its entire depth interval in the actual inspection camera.
      if (!geometry.boundingSphere) geometry.computeBoundingSphere();
      bounds.copy(geometry.boundingSphere!).applyMatrix4(mesh.matrixWorld).applyMatrix4(view.matrixWorldInverse);
      const depth: number = -bounds.center.z;
      if ((view instanceof THREE.PerspectiveCamera || view instanceof THREE.OrthographicCamera) &&
          depth - bounds.radius >= view.near && depth + bounds.radius <= view.far) continue;
      throw new Error(`The camera may clip ${name}.`);
    }
    if (attachments !== undefined) for (const [piece, parent] of attachments) {
      let node: THREE.Object3D | null = piece;
      while (node !== null && node !== model && node.visible) node = node.parent;
      if (node !== model || piece.parent !== parent ||
          !(AutoMovieRenderInspection.visibleMaterial(piece, view) instanceof THREE.Material))
        throw new Error(`Missing or hidden attachment ${piece.name}.`);
    }
  }
  const before: THREE.Scene["onBeforeRender"] = scene.onBeforeRender;
  const inspect: THREE.Scene["onBeforeRender"] = (...draw): void => {
    try {
      // Check what the scene has finally selected for this camera.
      before.apply(scene, draw);
      const [renderer, , view] = draw;
      const probe: THREE.Mesh | undefined = reference?.();
      const visible: boolean = probe === undefined ? root.visible : !root.visible && probe.visible && probe.parent === scene;
      if (!visible || renderer.clippingPlanes.length)
        throw new Error("The subject is hidden or sectioned.");
      verify(view);
    } catch (error) {
      root.visible = false;
      throw new Error(`Cannot draw ${shown ?? "an unplaced outfit"}: ${String(error)}`, { cause: error });
    }
  };
  scene.onBeforeRender = inspect;
  return {
    cover(report: IAutoMovieGarmentStretchFit.IReport | void, pose: string): void {
      shown = undefined;
      if (!report) throw new Error("Missing coverage report.");
      if (!report.success || report.findings?.length)
        throw new Error(`Invalid coverage: ${describeHumanGarmentCoverage(report) || "measurement failed"}.`, { cause: report });
      for (const { name } of required) {
        const region = report.regions.find((entry) => entry.name === name);
        if (region?.success && region.reason === null && region.required > 0 &&
            region.required < Infinity && region.unresolved === 0 && region.uncovered === 0) continue;
        throw new Error(`Missing complete coverage of ${name}.`, { cause: report });
      }
      if (report.regions.length !== required.length)
        throw new Error("Unexpected coverage regions.", { cause: report });
      for (const layer of layers) layer.version = layer.position.version;
      shown = pose;
    },
    check(): void {
      verify(camera);
    },
    dispose(): void {
      shown = undefined;
      if (scene.onBeforeRender === inspect) scene.onBeforeRender = before;
    },
  };
}
