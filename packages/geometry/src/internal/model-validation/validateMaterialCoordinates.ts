import type { IAutoMovieModelPart } from "@automovie/interface";

import type { IValidateMaterialLobesProps } from "./IValidateMaterialLobesProps";
import { materialTextureSlots } from "./materialTextureSlots";

/** Require each further coordinate set a material reads on every part citing it. */
export function validateMaterialCoordinates(
  props: IValidateMaterialLobesProps,
): void {
  const sets: Set<number> = new Set();
  for (const { reference } of materialTextureSlots(props.material))
    if (reference.texCoord > 0) sets.add(reference.texCoord);
  if (sets.size === 0) return;
  const checkPart = (part: IAutoMovieModelPart, index: number): void => {
    const { geometry }: IAutoMovieModelPart = part;
    for (const set of sets)
      if (geometry.type !== "mesh")
        props.collector.push(
          "type",
          `${props.partsPath}[${index}].geometry`,
          `material "${props.material.id}" reads coordinate set ${set}, so a part citing it needs a mesh that carries the set`,
          geometry.type,
        );
      else if (geometry.mesh.moreUvs?.[set - 1] === undefined)
        props.collector.push(
          "type",
          `${props.partsPath}[${index}].geometry.mesh.moreUvs[${set - 1}]`,
          `material "${props.material.id}" reads coordinate set ${set}, so a part citing it needs a mesh that carries the set`,
          null,
        );
  };
  if (props.partsByMaterial !== undefined) {
    const matching = props.partsByMaterial.get(props.material.id);
    if (matching !== undefined)
      for (let i: number = 0; i < matching.length; ++i) {
        const entry = matching[i]!;
        checkPart(entry.part, entry.index);
      }
    return;
  }
  props.parts.forEach((part: IAutoMovieModelPart, index: number): void => {
    if (part.material !== props.material.id) return;
    checkPart(part, index);
  });
}
