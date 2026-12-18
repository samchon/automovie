import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import type { AutoMovieArchetypeQuadrupedLead } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedLead";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";

/**
 * Every finding of an author's mass, tempo, lead and equipment sizes, all of
 * them at once: each size is a positive measure, a clearance may be zero and a
 * tempo lies from -1 to 1.
 *
 * @param archetype The family the findings name.
 * @param input The authored values, and the field the family takes its lead
 *   under.
 */
export function admitQuadrupedInputs(
  archetype: string,
  input: Readonly<{
    mass?: number;
    tempo?: number;
    lead?: AutoMovieArchetypeQuadrupedLead.IParams;
    leadField?: "collar" | "lead";
    equipment?: AutoMovieArchetypeQuadrupedEquipment.IParams;
  }>,
): IAutoMovieArchetypeError[] {
  const errors: IAutoMovieArchetypeError[] = [];
  const admit = (
    axis: string,
    value: number,
    unit: "kg" | "m",
    zero: boolean = false,
  ): void => {
    if (value > 0 || (zero && value === 0)) return;
    errors.push(
      createArchetypeError({
        kind: "parameter",
        archetype,
        axis,
        value,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          unit,
          ...(zero ? {} : { open: "minimum" }),
        },
        reason: `${axis} must be ${zero ? "zero or more" : "positive"}`,
        fix: `supply a ${axis} in the stated range`,
      }),
    );
  };
  const { mass, tempo, lead, equipment } = input;
  if (mass !== undefined) admit("mass", mass, "kg");
  if (tempo !== undefined && !(tempo >= -1 && tempo <= 1))
    errors.push(
      createArchetypeError({
        kind: "parameter",
        archetype,
        axis: "tempo",
        value: tempo,
        feasible: { kind: "range", minimum: -1, maximum: 1, unit: "" },
        reason: "tempo is a coordinate from -1 to 1 of the declared timing spread",
        fix: "give a tempo from -1 to 1",
      }),
    );
  if (lead !== undefined) {
    const field: string = input.leadField ?? "lead";
    for (const key of [
      "width",
      "thickness",
      "leadLength",
      "leadRadius",
    ] as const)
      admit(`${field}.${key}`, lead[key], "m");
    if (lead.leadRadius > Number.MAX_VALUE / 2)
      errors.push(
        createArchetypeError({
          kind: "parameter",
          archetype,
          axis: `${field}.leadRadius`,
          value: lead.leadRadius,
          feasible: null,
          reason: "the lead's diameter is no representable grip aperture",
          fix: "reduce the lead radius",
        }),
      );
  }
  const hook = (
    path: string,
    sizes: Readonly<AutoMovieArchetypeQuadrupedEquipment.IHook>,
  ): void => {
    for (const key of ["radius", "opening", "depth"] as const)
      admit(`${path}.${key}`, sizes[key], "m");
  };
  const yoke = equipment?.yoke;
  if (yoke !== undefined) {
    for (const key of ["width", "radius", "neckAt"] as const)
      admit(`equipment.yoke.${key}`, yoke[key], "m");
    admit("equipment.yoke.clearance", yoke.clearance, "m", true);
    hook("equipment.yoke.hook", yoke.hook);
  }
  const pack = equipment?.pack;
  if (pack !== undefined) {
    for (const key of ["length", "width", "thickness", "railRadius"] as const)
      admit(`equipment.pack.${key}`, pack[key], "m");
    admit("equipment.pack.clearance", pack.clearance, "m", true);
    hook("equipment.pack.hook", pack.hook);
  }
  return errors;
}
