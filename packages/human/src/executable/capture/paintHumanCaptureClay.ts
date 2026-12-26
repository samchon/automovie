import { AutoMovieRenderInspectionPalette } from "@automovie/render";
import * as THREE from "three";

/**
 * Paint every surface of a figure in the grey of the clay pass, so that every pass shows its form alone.
 *
 * A material keeps its own deformation, which a replaced one would lose.
 *
 * @throws Error naming a surface whose material cannot take the paint.
 */
export function paintHumanCaptureClay(figure: THREE.Object3D): void {
  figure.traverse((object: THREE.Object3D): void => {
    if (!(object instanceof THREE.Mesh)) return;
    const materials: readonly unknown[] = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (!(material instanceof THREE.MeshStandardMaterial))
        throw new Error(`The surface ${object.name} has a material that cannot become clay.`);
      material.color.setHex(AutoMovieRenderInspectionPalette.clay);
      material.map = null;
      material.vertexColors = false;
      material.emissive.setHex(0);
      material.roughness = 1;
      material.metalness = 0;
      if (material instanceof THREE.MeshPhysicalMaterial) {
        material.transmission = 0;
        material.clearcoat = 0;
        material.sheen = 0;
      }
      material.needsUpdate = true;
    }
  });
}
