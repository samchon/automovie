import type { IAutoMovieInspectionDiagnostics as Packet } from "@automovie/interface";

import type { IArchetypeContactMember } from "./IArchetypeContactMember";

/**
 * Capture-only evidence for the stock rest assemblies. Preserve primitive
 * dimensions and placements separately. Mark unobserved mesh identities
 * explicitly so the comparison retains partial coverage.
 */
export function readArchetypeContactModel(
  members: ReadonlyMap<string, IArchetypeContactMember>,
  lighting: string,
): Packet.IModel {
  const parts: Packet.IPart[] = [];
  for (const [name, { object, model }] of members) {
    const placement: string = JSON.stringify(object.matrixWorld.elements);
    const materials: Map<string, string> = new Map();
    for (const material of model.materials)
      materials.set(material.id, JSON.stringify([
        material.baseColor, material.metallic, material.roughness, material.emissive, material.opacity,
      ]));
    for (const part of model.parts) {
      const inputs: Record<string, string | null> = {
        placement,
        transform: JSON.stringify(part.transform),
        geometry: part.geometry.type === "primitive"
          ? JSON.stringify(part.geometry.shape)
          : null,
      };
      if (part.material !== null) {
        inputs.material = part.material;
        inputs.finish = materials.get(part.material) ?? null;
      }
      parts.push({ path: `set/${name}/${part.id}`, inputs });
    }
  }
  return { pose: "stock-rest", parts, lighting };
}
