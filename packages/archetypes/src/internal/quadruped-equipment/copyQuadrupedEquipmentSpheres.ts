import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/AutoMovieArchetypeQuadrupedEquipment";

/**
 * Copy body spheres without retaining producer-owned records.
 *
 * @param spheres Emitted sphere identities, positive radii and centres in
 *   neutral model metres; the plan supplies an empty list by default.
 * @returns Independent records of the additional body spheres.
 * @throws {RangeError} For a nonpositive sphere radius.
 */
export function copyQuadrupedEquipmentSpheres(
  spheres: readonly AutoMovieArchetypeQuadrupedEquipment.ISphere[],
): AutoMovieArchetypeQuadrupedEquipment.ISphere[] {
  return spheres.map(
    (
      sphere: AutoMovieArchetypeQuadrupedEquipment.ISphere,
    ): AutoMovieArchetypeQuadrupedEquipment.ISphere => {
      if (sphere.radius <= 0)
        throw new RangeError(
          "Additional equipment body spheres must be positive",
        );
      return {
        id: sphere.id,
        radius: sphere.radius,
        centre: { ...sphere.centre },
      };
    },
  );
}
