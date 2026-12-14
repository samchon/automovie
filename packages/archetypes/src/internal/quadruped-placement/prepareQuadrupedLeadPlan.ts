import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedLead } from "../../animals/AutoMovieArchetypeQuadrupedLead";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { prepareAnnularFitting } from "../equine-equipment/prepareAnnularFitting";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import type { IQuadrupedLeadPlan } from "./IQuadrupedLeadPlan";
import { admitQuadrupedLeadDimensions } from "./admitQuadrupedLeadDimensions";

/**
 * Admit one neck and retain its independent fixed-size assembly plan.
 */
export function prepareQuadrupedLeadPlan(
  rig: Pick<AutoMovieArchetypeQuadrupedBody.IRig, "neck" | "poll" | "neckRadius">,
  tack: AutoMovieArchetypeQuadrupedLead.IParams,
  archetype: string,
  maximumWidth?: number,
  handHeight?: number,
): AutoMovieArchetype.IAdmission<IQuadrupedLeadPlan> {
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    rig.poll,
    rig.neck,
  );
  const length: number = AutoMovieEngineVector3.length(axis);
  const errors: IAutoMovieArchetypeError[] = [];
  if (length <= 0)
    errors.push(createArchetypeError({
      kind: "parameter", archetype, axis: "neck", value: length,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "m", open: "minimum" },
      reason: "The collar needs a neck axis with positive length",
      fix: "Place the poll away from the neck root",
    }));
  if (rig.neckRadius <= 0)
    errors.push(createArchetypeError({
      kind: "parameter", archetype, axis: "neckRadius", value: rig.neckRadius,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "m", open: "minimum" },
      reason: "The collar needs a neck with positive radius",
      fix: "Supply the measured neck radius in metres",
    }));
  const aperture: ReturnType<typeof admitQuadrupedLeadDimensions> =
    admitQuadrupedLeadDimensions(
      tack,
      archetype,
      length <= 0 ? undefined : Math.min(length, maximumWidth ?? length),
    );
  if (!aperture.success)
    return { ...aperture, errors: [...errors, ...aperture.errors] };
  if (errors.length !== 0)
    return { success: false, value: null, errors, warnings: aperture.warnings };
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(rig.neck, rig.poll),
    0.5,
  );
  const half: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    axis,
    tack.width / (2 * length),
  );
  const attached: IAutoMovieVector3 = {
    ...centre,
    x: rig.neckRadius + tack.thickness,
  };
  const rise: number =
    handHeight !== undefined && handHeight > attached.y
      ? Math.min(
          tack.leadLength * 0.85,
          (handHeight - attached.y) / 0.85,
        )
      : 0;
  const run: number =
    rise > 0
      ? Math.sqrt(Math.max(0, tack.leadLength * tack.leadLength - rise * rise))
      : tack.leadLength;
  const end: IAutoMovieVector3 = {
    x: attached.x + run,
    y: attached.y + rise,
    z: attached.z,
  };
  const gripShare: number = rise > 0 ? 0.85 : 0.5;
  const dirX: number = run / tack.leadLength;
  const dirY: number = rise / tack.leadLength;
  const value: IQuadrupedLeadPlan = {
    from: AutoMovieEngineVector3.subtract(centre, half),
    to: AutoMovieEngineVector3.add(centre, half),
    collar: prepareAnnularFitting(rig.neckRadius, attached.x, tack.width),
    attached,
    end,
    radius: tack.leadRadius,
    length: tack.leadLength,
    aperture: aperture.value,
    frame: AutoMovieArchetypeFrame.facing(
      rise > 0
        ? {
            x: attached.x + run * gripShare,
            y: attached.y + rise * gripShare,
            z: attached.z,
          }
        : AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.add(attached, end),
            0.5,
          ),
      AutoMovieEngineVector3.create(-dirY, dirX, 0),
      AutoMovieEngineVector3.create(dirX, dirY, 0),
    ),
  };
  return { ...aperture, value };
}
