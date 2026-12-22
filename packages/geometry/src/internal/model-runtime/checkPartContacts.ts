import type { AutoMovieModelMaterial, IAutoMovieModelFriction, IAutoMovieModelYield } from "@automovie/interface";

import type { IModelInput } from "./IModelInput";
import type { ModelIssues } from "./ModelIssues";

/** Refuse a part whose stated friction or give no test could have measured. */
export function checkPartContacts(input: IModelInput, issues: ModelIssues): void {
  for (const [index, part] of input.parts.entries()) {
    const path: readonly (string | number)[] = ["parts", input.partIndices?.[index] ?? index];
    try {
      const rigidOnly = part.shape.type === "assembly" ? "A placed model states this on its own parts."
        : part.drawn || !input.physics ? "A part without mass and collider touches nothing." : null;
      if (part.friction) {
        if (rigidOnly) issues.fail("model.friction", "unsupported", [...path, "friction"], rigidOnly, part.id);
        checkFriction(part.friction, [...path, "friction"], issues);
      }
      if (part.yields) {
        if (rigidOnly) issues.fail("model.yields", "unsupported", [...path, "yields"], rigidOnly, part.id);
        checkYield(part.yields, input, [...path, "yields"], issues);
      }
    } catch (error) {
      issues.collect(error, "model.assembly", path);
    }
  }
}

function checkFriction(
  pairs: readonly IAutoMovieModelFriction[], path: readonly (string | number)[], issues: ModelIssues,
): void {
  const seen: Set<AutoMovieModelMaterial> = new Set();
  for (const [index, pair] of pairs.entries()) {
    if (seen.has(pair.against))
      issues.fail("model.friction", "duplicate", [...path, index, "against"], "State each material once.", pair.against);
    seen.add(pair.against);
    if (pair.kinetic < 0 || pair.kinetic > pair.static)
      issues.fail("model.friction", "range", [...path, index, "kinetic"],
        "Expected a coefficient from zero to the static one.", pair.kinetic);
  }
}

function checkYield(
  give: IAutoMovieModelYield, input: IModelInput, path: readonly (string | number)[], issues: ModelIssues,
): void {
  if (give.type === "sheet") {
    for (const name of ["warp", "weft", "shear", "bending"] as const) {
      const stiffness = give.fabric[name];
      if (stiffness !== undefined && stiffness <= 0)
        issues.fail("model.yields", "range", [...path, "fabric", name], "Expected a positive stiffness.", stiffness);
    }
    if (give.fabric.damping !== undefined && give.fabric.damping < 0)
      issues.fail("model.yields", "range", [...path, "fabric", "damping"], "Expected zero or more seconds.", give.fabric.damping);
    if (!give.held.length)
      issues.fail("model.yields", "reference", [...path, "held"], "A sheet hangs from at least one site.");
    for (const [index, id] of give.held.entries())
      if (!input.sites.some((site) => site.id === id))
        issues.fail("model.yields", "reference", [...path, "held", index], "The sheet is held at an unknown site.", id);
    return;
  }
  if (give.area <= 0)
    issues.fail("model.yields", "range", [...path, "area"], "Expected a positive indenter area.", give.area);
  if (!give.readings.length)
    issues.fail("model.yields", "reference", [...path, "readings"], "A squeeze needs at least one measured load.");
  let load: number = 0;
  let depth: number = 0;
  for (const [index, reading] of give.readings.entries()) {
    if (reading.load <= 0 || reading.load < load)
      issues.fail("model.yields", "range", [...path, "readings", index, "load"],
        "Expected a positive load, no less than the one before.", reading.load);
    if (reading.depth <= depth)
      issues.fail("model.yields", "range", [...path, "readings", index, "depth"],
        "Expected a depth below the one before.", reading.depth);
    ({ load, depth } = reading);
  }
  if (give.greatest < depth)
    issues.fail("model.yields", "range", [...path, "greatest"], "A measured depth passes the greatest one.", give.greatest);
}
