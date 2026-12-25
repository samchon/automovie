import type { IGltfAnisotropy } from "./IGltfAnisotropy";
import type { IGltfClearcoat } from "./IGltfClearcoat";
import type { IGltfSheen } from "./IGltfSheen";
import type { IGltfSpecular } from "./IGltfSpecular";
import type { IGltfVolume } from "./IGltfVolume";

/** Non-neutral surface properties requiring recipient support. */
export interface IGltfMaterialExtensions {
  /** Fraction transmitted through the surface. */
  KHR_materials_transmission?: Record<"transmissionFactor", number>;
  /** Dielectric index of refraction. */
  KHR_materials_ior?: Record<"ior", number>;
  /** Transparent layer over the surface. */
  KHR_materials_clearcoat?: IGltfClearcoat;
  /** Specular intensity with neutral white color. */
  KHR_materials_specular?: IGltfSpecular;
  /** Microfiber lobe. */
  KHR_materials_sheen?: IGltfSheen;
  /** Direction in the UV tangent frame. */
  KHR_materials_anisotropy?: IGltfAnisotropy;
  /** Factor on the emitted color, which reads as nits. */
  KHR_materials_emissive_strength?: Record<"emissiveStrength", number>;
  /** Homogeneous absorption in a closed medium. */
  KHR_materials_volume?: IGltfVolume;
}
