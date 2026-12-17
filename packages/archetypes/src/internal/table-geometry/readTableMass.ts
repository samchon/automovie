import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import type { IResolvedArchetypeMasses } from "../physical-properties/IResolvedArchetypeMasses";
import { ratioArchetypeMassArithmetic } from "../physical-properties/ratioArchetypeMassArithmetic";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import type { ITableMassLayout } from "./ITableMassLayout";
import type { ITableSnapshot } from "./ITableSnapshot";
import type { ITableTopFace } from "./ITableTopFace";
import { tablePlanFor } from "./tablePlanFor";

/** Stage only the demanded solid facts and detach public reductions. */
export function readTableMass(snapshot: ITableSnapshot, top: ITableTopFace) {
  const mass: number = snapshot.table.mass;
  const binding: NonNullable<ITableSnapshot["binding"]> = snapshot.binding =
    snapshot.binding?.fork() ?? tablePlanFor(top).bind({ ...top, mass });
  const layout: ITableMassLayout = binding.read("layout");
  function properties(): AutoMovieArchetypeMass.IProperties {
    const value: AutoMovieArchetypeMass.IProperties = binding.read(
      "resolved",
    ).properties;
    return {
      mass,
      centerOfMass: { ...value.centerOfMass },
      inertia: { ...value.inertia },
    };
  }
  return {
    layout,
    part(id: string): AutoMovieArchetype.IAdmission<number> {
      const index: number = layout.names.indexOf(id);
      if (index < 0)
        return refuseArchetypeVariant("table", "part", id, [...layout.names]);
      if (binding.slots.has("resolved"))
        return { success: true, value: binding.read("resolved").masses[id]! };
      const { scale, total } = binding.read("normalization");
      return { success: true, value: ratioArchetypeMassArithmetic(mass, layout.weights[index]!, scale, total) };
    },
    centre(): IAutoMovieVector3 {
      return { ...binding.read("centre") };
    },
    properties,
    resolved(): IResolvedArchetypeMasses {
      return { properties: properties(), masses: { ...binding.read("resolved").masses } };
    },
  };
}
