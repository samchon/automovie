import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPrimitiveMassArchetype } from "./IPrimitiveMassArchetype";
import { productArchetypeMassArithmetic } from "./productArchetypeMassArithmetic";
import { sumArchetypeMassArithmetic } from "./sumArchetypeMassArithmetic";
import { transversePrimitiveMassArchetype } from "./transversePrimitiveMassArchetype";

/**
 * Uniform-solid formulas in the primitive's axes.
 *
 * @param shape The primitive.
 * @returns Its volume, centroid and central inertia per unit mass, or null for
 *   a plane, which bounds no volume.
 */
export function evaluatePrimitiveMassArchetype(
  shape: IAutoMoviePrimitiveShape,
): IPrimitiveMassArchetype | null {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  switch (shape.type) {
    case "box":
      return {
        volume: productArchetypeMassArithmetic(
          shape.width,
          shape.height,
          shape.depth,
        ),
        centroid: zero,
        unit: {
          x: transversePrimitiveMassArchetype(shape.height, shape.depth),
          y: transversePrimitiveMassArchetype(shape.width, shape.depth),
          z: transversePrimitiveMassArchetype(shape.width, shape.height),
        },
      };
    case "sphere":
      return {
        volume: productArchetypeMassArithmetic(
          (4 / 3) * Math.PI,
          shape.radius,
          shape.radius,
          shape.radius,
        ),
        centroid: zero,
        unit: {
          x: productArchetypeMassArithmetic(0.4, shape.radius, shape.radius),
          y: productArchetypeMassArithmetic(0.4, shape.radius, shape.radius),
          z: productArchetypeMassArithmetic(0.4, shape.radius, shape.radius),
        },
      };
    case "cylinder": {
      const across: number = sumArchetypeMassArithmetic([
        productArchetypeMassArithmetic(0.25, shape.radius, shape.radius),
        productArchetypeMassArithmetic(1 / 12, shape.height, shape.height),
      ]);
      return {
        volume: productArchetypeMassArithmetic(
          Math.PI,
          shape.radius,
          shape.radius,
          shape.height,
        ),
        centroid: zero,
        unit: {
          x: across,
          y: productArchetypeMassArithmetic(0.5, shape.radius, shape.radius),
          z: across,
        },
      };
    }
    case "cone": {
      // Apex at -h/2 and base at +h/2: the centroid lies a quarter of the height from the base.
      const across: number = sumArchetypeMassArithmetic([
        productArchetypeMassArithmetic(3 / 20, shape.radius, shape.radius),
        productArchetypeMassArithmetic(3 / 80, shape.height, shape.height),
      ]);
      return {
        volume: productArchetypeMassArithmetic(
          Math.PI / 3,
          shape.radius,
          shape.radius,
          shape.height,
        ),
        centroid: { x: 0, y: shape.height / 4, z: 0 },
        unit: {
          x: across,
          y: productArchetypeMassArithmetic(0.3, shape.radius, shape.radius),
          z: across,
        },
      };
    }
    case "capsule": {
      // A cylinder of length h and two hemispheres, each with its centroid 3r/8 beyond the cylinder's end and a transverse central moment of 83/320 m r^2.
      const r: number = shape.radius;
      const h: number = shape.height;
      const cylinder: number = productArchetypeMassArithmetic(
        Math.PI,
        r,
        r,
        h,
      );
      const hemisphere: number = productArchetypeMassArithmetic(
        (2 / 3) * Math.PI,
        r,
        r,
        r,
      );
      const volume: number = cylinder + 2 * hemisphere;
      const cylinderShare: number = cylinder / volume;
      const hemisphereShare: number = (2 * hemisphere) / volume;
      const shift: number = h / 2 + (3 * r) / 8;
      const across: number = sumArchetypeMassArithmetic([
        productArchetypeMassArithmetic(cylinderShare, 0.25, r, r),
        productArchetypeMassArithmetic(cylinderShare, 1 / 12, h, h),
        productArchetypeMassArithmetic(hemisphereShare, 83 / 320, r, r),
        productArchetypeMassArithmetic(hemisphereShare, shift, shift),
      ]);
      const along: number = sumArchetypeMassArithmetic([
        productArchetypeMassArithmetic(cylinderShare, 0.5, r, r),
        productArchetypeMassArithmetic(hemisphereShare, 0.4, r, r),
      ]);
      return {
        volume,
        centroid: zero,
        unit: { x: across, y: along, z: across },
      };
    }
    case "plane":
      return null;
  }
}
