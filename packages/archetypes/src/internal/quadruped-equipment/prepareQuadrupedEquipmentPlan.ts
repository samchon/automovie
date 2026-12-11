import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/AutoMovieArchetypeQuadrupedEquipment";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeError } from "@automovie/interface";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { reportArchetypeDrawError } from "../seeded-parameters/reportArchetypeDrawError";
import type { IQuadrupedEquipmentPlan } from "./IQuadrupedEquipmentPlan";
import type { QuadrupedEquipmentPart } from "./QuadrupedEquipmentPart";
import { aboveQuadrupedEquipmentSpheres } from "./aboveQuadrupedEquipmentSpheres";
import { admitQuadrupedEquipmentBox } from "./admitQuadrupedEquipmentBox";
import { admitQuadrupedEquipmentRod } from "./admitQuadrupedEquipmentRod";
import { copyQuadrupedEquipmentSpheres } from "./copyQuadrupedEquipmentSpheres";

/**
 * Begin a preflight without retaining or changing an animal builder.
 *
 * @param archetype Producer identity used by equipment refusals.
 * @param input Emitted additional body spheres in neutral model metres;
 *   defaults to an empty list and is copied once.
 * @returns The empty plan, recording admitted parts and contacts.
 * @throws {RangeError} If an additional sphere radius is not positive.
 */
export function prepareQuadrupedEquipmentPlan(
  archetype: string,
  input: readonly AutoMovieArchetypeQuadrupedEquipment.ISphere[] = [],
  errors?: IAutoMovieArchetypeError[],
): IQuadrupedEquipmentPlan {
  const spheres: readonly AutoMovieArchetypeQuadrupedEquipment.ISphere[] =
    copyQuadrupedEquipmentSpheres(input);
  const parts: QuadrupedEquipmentPart[] = [];
  const contacts: (IAutoMovieAffordance & {
    id: AutoMovieArchetypeQuadrupedEquipment.Affordance;
  })[] = [];
  let fields: IAutoMovieArchetypeError[] | undefined;
  const plan: IQuadrupedEquipmentPlan = {
    bridgeHeight,
    emit,
    rod,
    box,
    hook,
    admitHook,
    admitFields,
    positive,
    nonnegative,
    atMost,
    parameter,
    refuse,
  };
  return plan;

  function bridgeHeight(
    minimum: number,
    halfSpan: number,
    z: number,
    radius: number,
    clearance: number,
  ): number {
    positive("pack.bridge.height", minimum);
    positive("pack.bridge.halfSpan", halfSpan);
    positive("pack.bridge.radius", radius);
    nonnegative("pack.clearance", clearance);
    return aboveQuadrupedEquipmentSpheres(
      spheres,
      minimum,
      halfSpan,
      z,
      radius,
      clearance,
    );
  }

  function emit(
    builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeQuadrupedEquipment.Affordance,
      AutoMovieArchetypeQuadrupedBody.Dimension
    >,
  ): void {
    for (const part of parts)
      if (part.kind === "rod")
        builder.rod(part.id, part.radius, part.from, part.to, {
          color: part.color,
        });
      else builder.box(part.id, part.size, part.at, { color: part.color });
    for (const contact of contacts)
      builder.affordance(structuredClone(contact));
  }

  function rod(
    id: string,
    radius: number,
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    color: string,
    clearance: number = 0,
  ): void {
    positive(`${id}.radius`, radius);
    positive(
      `${id}.length`,
      AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(to, from)),
    );
    nonnegative(`${id}.clearance`, clearance);
    admitQuadrupedEquipmentRod(
      spheres,
      archetype,
      id,
      radius,
      from,
      to,
      clearance,
    );
    parts.push({ kind: "rod", id, radius, from, to, color });
  }

  function box(
    id: string,
    size: IAutoMovieVector3,
    at: IAutoMovieVector3,
    color: string,
    clearance: number = 0,
  ): void {
    nonnegative(`${id}.clearance`, clearance);
    admitQuadrupedEquipmentBox(spheres, archetype, id, size, at, clearance);
    parts.push({ kind: "box", id, size, at, color });
  }

  function hook(
    name: string,
    id: AutoMovieArchetypeQuadrupedEquipment.Affordance,
    base: IAutoMovieVector3,
    hook: AutoMovieArchetypeQuadrupedEquipment.IHook,
    color: string,
    clearance: number = 0,
  ): void {
    const half: number = hook.opening / 2 + hook.radius;
    const bearing: IAutoMovieVector3 = { ...base, y: base.y + hook.radius };

    const top: number = bearing.y + hook.depth;
    // An infinite top marks overflow of the rise above the bearing.
    if (top === Infinity)
      refuse(
        id === "hitch" ? "yoke.hook.depth" : "pack.hook.depth",
        hook.depth,
        "the hook depth exceeds the remaining vertical range above its bearing",
        "reduce the hook depth or lower its bearing surface",
      );

    rod(
      `${name}-base`,
      hook.radius,
      { ...base, z: base.z - half },
      { ...base, z: base.z + half },
      color,
      clearance,
    );
    for (const end of [-1, 1] as const)
      rod(
        `${name}-upright-${end}`,
        hook.radius,
        { ...base, z: base.z + end * half },
        {
          ...base,
          y: top,
          z: base.z + end * half,
        },
        color,
        clearance,
      );
    contacts.push({
      id,
      kind: "hook",
      extent: null,
      frame: AutoMovieArchetypeFrame.upright(bearing),
    });
  }

  function admitHook(
    name: string,
    hook: AutoMovieArchetypeQuadrupedEquipment.IHook,
  ): void {
    for (const key of ["radius", "opening", "depth"] as const)
      positive(`${name}.${key}`, hook[key]);
  }

  function admitFields(check: () => void): boolean {
    const initial: number | undefined = errors?.length;
    fields = errors;
    try {
      check();
    } finally {
      fields = undefined;
    }
    return errors?.length === initial;
  }

  function positive(axis: string, value: number): void {
    if (value <= 0)
      parameter(
        axis,
        value,
        "the authored or actual length must be strictly positive",
        "supply a positive length in metres",
      );
  }

  function nonnegative(axis: string, value: number): void {
    if (value < 0)
      parameter(
        axis,
        value,
        "clearance must be nonnegative",
        "supply zero or a positive clearance in metres",
      );
  }

  function atMost(axis: string, value: number, maximum: number): void {
    if (maximum <= 0 || value > maximum)
      parameter(
        axis,
        value,
        `the complete occupied length must not exceed ${maximum} m`,
        "reduce the equipment dimensions to fit the actual rig",
      );
  }

  function parameter(
    axis: string,
    value: unknown,
    reason: string,
    fix: string,
  ): void {
    reportArchetypeDrawError(fields, finding(axis, value, reason, fix));
  }

  function refuse(
    axis: string,
    value: unknown,
    reason: string,
    fix: string,
  ): never {
    throw finding(axis, value, reason, fix);
  }

  function finding(
    axis: string,
    value: unknown,
    reason: string,
    fix: string,
  ): IAutoMovieArchetypeError {
    return createArchetypeError({
      kind: "parameter",
      archetype,
      axis,
      value,
      feasible: null,
      reason,
      fix,
    });
  }
}
