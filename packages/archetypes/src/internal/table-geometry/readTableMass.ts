import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import type { IArchetypeMassArithmeticNormalizationResult } from "../physical-properties/IArchetypeMassArithmeticNormalizationResult";
import type { IPlacedArchetypeSolid } from "../physical-properties/IPlacedArchetypeSolid";
import { finishPlacedArchetypeMass } from "../physical-properties/finishPlacedArchetypeMass";
import { normalizationArchetypeMassArithmetic } from "../physical-properties/normalizationArchetypeMassArithmetic";
import { ratioArchetypeMassArithmetic } from "../physical-properties/ratioArchetypeMassArithmetic";
import { vectorMeanArchetypeMassArithmetic } from "../physical-properties/vectorMeanArchetypeMassArithmetic";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import type { ITableTopFace } from "./ITableTopFace";
import type { ITableMassLayout } from "./ITableMassLayout";
import type { ITableSnapshot } from "./ITableSnapshot";
import { tableMassLayout } from "./tableMassLayout";

/** Read only the requested reduction of the table's admitted axial solids. */
export function readTableMass(snapshot: ITableSnapshot, top: ITableTopFace) {
  snapshot.layout ??= tableMassLayout(top);
  const layout: ITableMassLayout = snapshot.layout;
  const mass: number = snapshot.table.mass;
  function normalized(): IArchetypeMassArithmeticNormalizationResult {
    snapshot.normalization ??= normalizationArchetypeMassArithmetic(layout.weights);
    return snapshot.normalization;
  }
  function centre(): IAutoMovieVector3 {
    snapshot.centre ??= vectorMeanArchetypeMassArithmetic(layout.centres, layout.weights);
    return snapshot.centre;
  }
  function properties(): AutoMovieArchetypeMass.IProperties {
    if (snapshot.properties !== undefined) return snapshot.properties;
    const axes: IPlacedArchetypeSolid["axes"] = [
      { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 },
    ];
    const solids: IPlacedArchetypeSolid[] = layout.weights.map(
      (share: number, i: number): IPlacedArchetypeSolid => ({
        share, axes, entry: undefined, centre: layout.centres[i]!, unit: layout.units[i]!,
      }),
    );
    snapshot.properties = finishPlacedArchetypeMass(mass, solids, normalized(), centre());
    return snapshot.properties;
  }
  return {
    part(id: string): AutoMovieArchetype.IAdmission<number> {
      const index: number = layout.names.indexOf(id);
      if (index < 0) return refuseArchetypeVariant("table", "part", id, [...layout.names]);
      const { scale, total } = normalized();
      return { success: true, value: ratioArchetypeMassArithmetic(mass, layout.weights[index]!, scale, total) };
    },
    centre(): IAutoMovieVector3 {
      return { ...centre() };
    },
    properties(): AutoMovieArchetypeMass.IProperties {
      const value: AutoMovieArchetypeMass.IProperties = properties();
      return { mass, centerOfMass: { ...value.centerOfMass }, inertia: { ...value.inertia } };
    },
  };
}
