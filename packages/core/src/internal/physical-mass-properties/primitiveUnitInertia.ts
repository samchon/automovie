import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Central moments per unit mass of a uniform solid primitive about its own
 * axes, square metres; `null` for a plane.
 *
 * Follows `*_volume_unit_inertia` and `from_capsule` of Parry `b3c3584ce9`,
 * `src/mass_properties/mass_properties_{cuboid,ball,cylinder,cone,capsule}.rs`
 * (Apache-2.0).
 */
export function primitiveUnitInertia(
  shape: IAutoMoviePrimitiveShape,
): IAutoMovieVector3 | null {
  switch (shape.type) {
    case "box": {
      const x: number = (shape.width * shape.width) / 12;
      const y: number = (shape.height * shape.height) / 12;
      const z: number = (shape.depth * shape.depth) / 12;
      return { x: y + z, y: x + z, z: x + y };
    }
    case "sphere": {
      const about: number = 0.4 * shape.radius * shape.radius;
      return { x: about, y: about, z: about };
    }
    case "cylinder": {
      const radius: number = shape.radius * shape.radius;
      const across: number = (3 * radius + shape.height * shape.height) / 12;
      return { x: across, y: radius / 2, z: across };
    }
    case "cone": {
      const radius: number = shape.radius * shape.radius;
      const across: number =
        0.15 * radius + 0.0375 * shape.height * shape.height;
      return { x: across, y: 0.3 * radius, z: across };
    }
    case "capsule": {
      const { radius: r, height: h } = shape;
      // Cylinder and ball volumes over their common factor, pi r^2.
      const body: number = h / (h + (4 / 3) * r);
      const caps: number = 1 - body;
      const across: number =
        (body * (3 * r * r + h * h)) / 12 +
        caps * (0.4 * r * r + 0.25 * h * h + 0.375 * h * r);
      return {
        x: across,
        y: body * 0.5 * r * r + caps * 0.4 * r * r,
        z: across,
      };
    }
    case "plane":
      return null;
  }
}
