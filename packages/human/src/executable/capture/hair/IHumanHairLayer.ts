import type * as THREE from "three";

import type { HumanHairColor } from "../../../internal/hair-material/HumanHairColor";
import type { IHumanHairSurface } from "../hair-material/IHumanHairSurface";

/** One mesh of a cut beside its single hairs: the core, the strips or the strokes. */
export interface IHumanHairLayer {
  readonly name: "scalp.core" | "scalp.cards" | "scalp.strokes";

  /**
   * Place in the order of drawing. Blended hair is drawn after the brows and the lashes
   * that it hangs over, which are blended too, and strokes after strips.
   */
  readonly order: number;
  readonly geometry: THREE.BufferGeometry;

  /** Make its surface in a colour, which the caller releases. */
  readonly dress: (color: HumanHairColor) => IHumanHairSurface;
}
