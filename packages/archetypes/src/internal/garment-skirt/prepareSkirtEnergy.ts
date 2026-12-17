import { AutoMovieCoreGarmentFabric as Fabric } from "@automovie/core";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtEdge } from "./ISkirtEdge";
import type { ISkirtEnergy } from "./ISkirtEnergy";
import { prepareSkirtLimit } from "./prepareSkirtLimit";
import { skirtError } from "./skirtError";

/** Material geometry and force bounds depend on the cut, never on the contact iterate. */
export function prepareSkirtEnergy(
  cut: Skirt.ICut,
  settings: Skirt.ISettings | Skirt.IMaterialSettings,
  edges: readonly ISkirtEdge[],
): Skirt.Result<Skirt.ISettings | ISkirtEnergy> {
  if (
    "compliance" in settings &&
    (!settings.compliance ||
    !settings.bendCompliance)
  )
    return { success: true, value: settings };
  const { masses, rims } = cut.topology;
  const columns: number = rims[0]!.particles.length;
  const inverse: Float64Array = new Float64Array(masses.length);
  let potential: Fabric.IPotential | undefined;
  const springs: { a: number; b: number; rest: number; stiffness: number }[] = [];
  if ("fabric" in settings) {
    const prepared = Fabric.prepare(cut.topology, cut.pattern, settings.fabric);
    if (!prepared.success) return prepared;
    const { unresolvedFaces, averagedFaces } = prepared.value;
    if (
      settings.fabric.bending &&
      (unresolvedFaces.length ||
      averagedFaces.length)
    )
      return { success: false, value: null, errors: [skirtError("curvature",
        { unresolvedFaces, averagedFaces }, "a resolved bending stencil on each sewn face")] };
    potential = prepared.value.potential();
    inverse.set(potential.diagonal);
  } else {
    const { compliance, bendCompliance } = settings;
    for (const { a, b, rest, bend } of edges) {
      const stiffness: number = 1 / (bend ? bendCompliance : compliance);
      inverse[a]! += 2 * stiffness;
      inverse[b]! += 2 * stiffness;
      springs.push({ a: 3 * a, b: 3 * b, rest, stiffness });
    }
    // Allocate half of every structural spring to each incident face.
    // On a triangle, sum |u-v|² = 3 sum |u|² - |u+v+w|², saving k/2
    // per corner over the separate edge bounds. Unpaired boundary halves
    // and the opposing-vertex springs retain the edge bound.
    for (const i of cut.topology.indices)
      inverse[cut.topology.particles[i]!]! -= 0.5 / compliance;
  }
  for (let i: number = columns; i < inverse.length; ++i)
    inverse[i] = 1 / inverse[i]!;
  const { steps, iterations, speed, stretch } = settings;
  const inextensible = "fabric" in settings ? settings.inextensible : undefined;
  return { success: true, value: {
    measurePressure: settings.measurePressure,
    inextensible,
    projectStretch: inextensible && prepareSkirtLimit(cut.topology, columns, inextensible.limit),
    steps, iterations, speed, stretch, inverse, potential, springs,
    limits: "fabric" in settings ? settings.limits : undefined,
    thickness: "fabric" in settings ? settings.fabric.thickness : settings.thickness,
  } };
}
