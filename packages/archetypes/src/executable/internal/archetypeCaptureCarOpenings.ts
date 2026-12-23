import type { AutoMovieCompilerModel } from "@automovie/compiler";
import { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "./capture-subjects/createStillArchetypeCaptureSubject";
import { openCaptureJoints } from "./capture-subjects/openCaptureJoints";
import { captureCar } from "./captureCar";

const REAR = ["rearLeftDoor", "rearRightDoor", "rearLeftWindow", "rearRightWindow"] as const;
const OPENINGS = {
  sedan: [...REAR, "boot"],
  hatchback: [...REAR, "boot"],
  pickup: [...REAR, "tailgate"],
  van: ["slidingDoor", "cargoLeftDoor", "cargoRightDoor"],
} as const satisfies Record<AutoMovieArchetypeCar.Kind, readonly AutoMovieArchetypeCar.Affordance[]>;

/** Full bump and full lock, which bring the wheels nearest to their arches. */
const WHEELS = [
  "wheel",
  "frontLeftSuspension",
  "frontRightSuspension",
  "rearLeftSuspension",
  "rearRightSuspension",
] as const satisfies readonly AutoMovieArchetypeCar.Affordance[];

/**
 * Demand every opening designed for the class, including both window slides,
 * and the wheels inside their arches at the end of their travels.
 */
export function archetypeCaptureCarOpenings(compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject {
  return createStillArchetypeCaptureSubject(compiler, Object.fromEntries(
    AutoMovieArchetypeCar.KINDS.flatMap((kind) => {
      const declaration = captureCar(kind, { file: "src/executable/internal/archetypeCaptureCarOpenings.ts", line: 25, column: 27 });
      return [
        [`${kind}-closed`, declaration],
        [`${kind}-open`, { declaration, state: openCaptureJoints(OPENINGS[kind]) }],
        [`${kind}-full-lock`, { declaration, state: openCaptureJoints(WHEELS) }],
      ] as const;
    }),
  ));
}
