import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";

/** One authored layout for each floor cushion kind, without a measured product. */
export const FLOOR_CUSHION_REFERENCE: Readonly<{
  zabuton: Readonly<
    Record<AutoMovieArchetypeFloorCushion.ZabutonDimension | "mass", number>
  >;
  pouf: Readonly<
    Record<AutoMovieArchetypeFloorCushion.PoufDimension | "mass", number>
  >;
  beanBag: Readonly<
    Record<AutoMovieArchetypeFloorCushion.BeanBagDimension | "mass", number>
  >;
}> = {
  zabuton: { width: 0.55, length: 0.59, thickness: 0.08, seam: 0.012, mass: 1 },
  pouf: { diameter: 0.55, height: 0.35, edgeRadius: 0.07, mass: 5 },
  beanBag: {
    diameter: 0.85,
    height: 0.3,
    edgeRadius: 0.1,
    bolsterHeight: 0.5,
    bolsterDepth: 0.3,
    mass: 6,
  },
};
