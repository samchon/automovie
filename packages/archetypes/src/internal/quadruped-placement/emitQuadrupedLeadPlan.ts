import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { emitAnnularFitting } from "../equine-equipment/emitAnnularFitting";
import type { IQuadrupedLeadPlan } from "./IQuadrupedLeadPlan";

/**
 * Emit the admitted collar shell, lead and its grasp into a builder.
 */
export function emitQuadrupedLeadPlan<Id extends string, Dimension extends string>(
  plan: IQuadrupedLeadPlan,
  builder: AutoMovieArchetypeBuilder<Id, Dimension>,
  id: Id,
): void {
  emitAnnularFitting(
    builder,
    "collar",
    plan.collar,
    plan.from,
    plan.to,
    "#645139",
  );
  builder.rod("lead", plan.radius, plan.attached, plan.end, {
    color: "#645139",
  });
  builder.affordance({
    id,
    kind: "rein",
    materialPart: "lead",
    symmetry: "round",
    grip: "power",
    frame: {
      translation: { ...plan.frame.translation },
      rotation: { ...plan.frame.rotation },
      scale: { ...plan.frame.scale },
    },
    extent: null,
    aperture: plan.aperture,
    length: plan.length,
  });
}
