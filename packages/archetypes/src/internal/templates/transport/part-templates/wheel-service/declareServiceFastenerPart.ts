import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWheelService } from "../../../../../templates/vehicles/AutoMovieArchetypeWheelService";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";
import { tubeSolid } from "../mechanism/tubeSolid";
import { serviceSize } from "./serviceSize";

/** Declare a stem, a clamping flange and a hexagonal head that turn together about `+X`. */
export function declareServiceFastenerPart(
  params: AutoMovieArchetypeWheelService.IPartParams = {},
): IAutoMoviePartAssembly {
  const { stemRadius, clampRadius, clampThickness, fastenerRadius, fastenerHead } =
    serviceSize(params);
  const across = facing("+x", "+y");
  const face: PartMeasure = plus(clampThickness, fastenerHead);
  const rod = (
    radii: readonly [outer: PartMeasure, inner: PartMeasure],
    length: PartMeasure,
    from: PartMeasure,
  ) => tubeSolid("steel", radii, length, [from, 0, 0], { ...BY_VOLUME, turn: across });
  const head = rod([fastenerRadius, 0], fastenerHead, clampThickness);
  return declareMechanismPart({
    members: {
      body: {
        sites: { mount: pointContact([0, 0, 0], across) },
        ports: { mount: { at: [0, 0, 0], turn: across, accepts: "both" } },
      },
      turn: {
        joint: { type: "hinge", at: [0, 0, 0], turn: across, range: "endless" },
        solids: {
          stem: rod([stemRadius, 0], clampThickness, 0),
          clamp: rod([clampRadius, stemRadius], clampThickness, 0),
          head: {
            ...head,
            shape: {
              type: "tube",
              segments: 6,
              stations: [
                { y: 0, outer: fastenerRadius },
                { y: fastenerHead, outer: fastenerRadius },
              ],
            },
          },
        },
        sites: {
          drive: { at: [face, 0, 0], turn: across, surface: { type: "round", radius: fastenerRadius } },
        },
      },
    },
    totalKg: params.mass ?? 0.25,
    drawings: params.drawings,
  });
}
