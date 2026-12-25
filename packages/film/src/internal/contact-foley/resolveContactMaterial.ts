import type { AutoMovieAcousticMaterial } from "@automovie/interface";

import { CONTACT_MODES } from "./CONTACT_MODES";
import type { ContactModeMaterial } from "./ContactModeMaterial";

/** The synthesis data of a named class, of a substance or of a body's own modes. */
export function resolveContactMaterial(
  material: AutoMovieAcousticMaterial,
): ContactModeMaterial {
  if (typeof material === "string") return CONTACT_MODES.materials[material];
  const { contactSeconds }: Exclude<AutoMovieAcousticMaterial, string> = material;
  if (material.type === "modes")
    return { kind: "modes", modes: material.modes, contactSeconds };
  return {
    kind: "beam",
    waveSpeed: Math.sqrt(material.youngsModulus / material.density),
    lossFactor: material.lossFactor,
    slenderness: material.slenderness,
    contactSeconds,
  };
}
