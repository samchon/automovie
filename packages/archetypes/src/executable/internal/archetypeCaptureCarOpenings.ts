import type { IAutoMovieCompilerLocation } from "@automovie/interface";

import { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import { CAR_INPUTS } from "../cases/internal/CAR_INPUTS";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject, openCaptureJoints } from "./capture-subjects/createStillArchetypeCaptureSubject";

const REAR = ["rearLeftDoor", "rearRightDoor", "rearLeftWindow", "rearRightWindow"] as const;
const OPENINGS = {
  sedan: [...REAR, "boot"],
  hatchback: [...REAR, "boot"],
  pickup: [...REAR, "tailgate"],
  van: ["slidingDoor", "cargoLeftDoor", "cargoRightDoor"],
} as const satisfies Record<AutoMovieArchetypeCar.Kind, readonly AutoMovieArchetypeCar.Affordance[]>;

/** The same class and installed controls for closed and open views. */
export function captureCar(kind: AutoMovieArchetypeCar.Kind, location: IAutoMovieCompilerLocation) {
  return AutoMovieArchetypeCar.create({ kind, location, ...CAR_INPUTS[kind] }, 17);
}

/** Demand every opening designed for the class, including both window slides. */
export function archetypeCaptureCarOpenings(): IArchetypeCaptureSubject {
  return createStillArchetypeCaptureSubject(Object.fromEntries(
    AutoMovieArchetypeCar.KINDS.flatMap((kind) => {
      const declaration = captureCar(kind, { file: "src/executable/internal/archetypeCaptureCarOpenings.ts", line: 25, column: 27 });
      return [
        [`${kind}-closed`, declaration],
        [`${kind}-open`, { declaration, state: openCaptureJoints(OPENINGS[kind]) }],
      ] as const;
    }),
  ));
}
