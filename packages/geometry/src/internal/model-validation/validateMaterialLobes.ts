import { IAutoMovieMaterial, IAutoMovieModelPart } from "@automovie/interface";

import type { IViolationAppendRangeItemsSink } from "../validation-diagnostics/IViolationAppendRangeItemsSink";
import { validateColor } from "../validation-diagnostics/validateColor";
import type { IValidateMaterialLobesProps } from "./IValidateMaterialLobesProps";
import { validateMaterialCoordinates } from "./validateMaterialCoordinates";

/**
 * Admit the optional anisotropy, fibre, sheen and specular-intensity lobes of one
 * material: record shapes, `[0, 1]` strengths and roughness, a rotation, a
 * linear sheen colour, and fibres that have a direction and a spread.
 *
 * Absent lobes are left alone, because omission is the renderer's neutral
 * response. The anisotropy direction image is admitted with every other
 * binding by `materialTextureSlots`, and a part citing an anisotropic
 * material must be a mesh carrying UV0, because the highlight direction is
 * measured in that tangent frame and tessellated primitives emit no texture
 * coordinates. A part also needs every further coordinate set the material's
 * bindings read.
 */
export function validateMaterialLobes(
  props: IValidateMaterialLobesProps,
): void {
  const {
    material,
    path,
    collector,
  }: {
    material: IAutoMovieMaterial;
    path: string;
    collector: IViolationAppendRangeItemsSink;
  } = props;
  validateMaterialCoordinates(props);
  const anisotropy: IAutoMovieMaterial["anisotropy"] = material.anisotropy;
  if (anisotropy !== undefined) {
    collector.range(
      `${path}.anisotropy.strength`,
      anisotropy.strength,
      0,
      1,
      "anisotropy strength",
    );
    // The highlight direction lives in the UV0 tangent frame.
    if (anisotropy.strength > 0 || material.fibre !== undefined) {
      const checkUv0 = (part: IAutoMovieModelPart, index: number): void => {
        if (part.geometry.type !== "mesh" || part.geometry.mesh.uvs === null)
          collector.push(
            "type",
            part.geometry.type === "mesh"
              ? `${props.partsPath}[${index}].geometry.mesh.uvs`
              : `${props.partsPath}[${index}].geometry`,
            `material "${material.id}" is anisotropic, so a part citing it needs a mesh with UV0 for its tangent frame`,
            part.geometry.type === "mesh" ? null : part.geometry.type,
          );
      };
      if (props.partsByMaterial !== undefined) {
        const matching = props.partsByMaterial.get(material.id);
        if (matching !== undefined)
          for (let i: number = 0; i < matching.length; ++i) {
            const entry = matching[i]!;
            checkUv0(entry.part, entry.index);
          }
      } else {
        props.parts.forEach((part: IAutoMovieModelPart, index: number): void => {
          if (part.material === material.id) checkUv0(part, index);
        });
      }
    }
  }
  const fibre: IAutoMovieMaterial["fibre"] = material.fibre;
  if (fibre !== undefined) {
    if (anisotropy === undefined)
      collector.push("type", `${path}.anisotropy`, "fibres run along the direction of the anisotropy, so it has to be stated", null);
    if (fibre.spreadAlongDeg <= 0)
      collector.push("range", `${path}.fibre.spreadAlongDeg`, "expected positive degrees", fibre.spreadAlongDeg);
  }
  const sheen: IAutoMovieMaterial["sheen"] = material.sheen;
  if (sheen !== undefined) {
    validateColor(sheen.color, `${path}.sheen.color`, collector);
    collector.range(
      `${path}.sheen.roughness`,
      sheen.roughness,
      0,
      1,
      "sheen roughness",
    );
  }
  if (material.specularIntensity !== undefined)
    collector.range(
      `${path}.specularIntensity`,
      material.specularIntensity,
      0,
      1,
      "specular intensity",
    );
}
