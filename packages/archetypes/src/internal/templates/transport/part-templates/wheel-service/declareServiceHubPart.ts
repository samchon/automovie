import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWheelService } from "../../../../../templates/vehicles/AutoMovieArchetypeWheelService";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { boxSolid } from "../mechanism/boxSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { pointContact } from "../mechanism/pointContact";
import { roundContact } from "../mechanism/roundContact";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { boreFit } from "./boreFit";
import { serviceSize } from "./serviceSize";

/**
 * Declare a hub whose flange and pilot turn on a carrier that stands still.
 *
 * The axle lies along `+X` at the radius of the wheel over the origin, and the wheel seats at
 * `X = 0`.
 */
export function declareServiceHubPart(
  params: AutoMovieArchetypeWheelService.IPartParams = {},
): IAutoMoviePartAssembly {
  const size = serviceSize(params);
  const { radius, flangeThickness, pilotRadius, pilotLength, carrierLength, carrierDrop } = size;
  const axle: PartPoint = [0, radius, 0];
  const across = facing("+x", "+y");
  const inboard: PartMeasure = minus(times(-1, flangeThickness), times(0.5, carrierLength));
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          carrier: boxSolid(
            "steel",
            [carrierLength, times(2, carrierDrop), size.carrierDepth],
            [inboard, radius, 0],
            BY_VOLUME,
          ),
        },
        sites: {
          liftMount: padContact(
            [carrierLength, size.carrierDepth],
            [inboard, minus(radius, carrierDrop), 0],
            facing("-y"),
          ),
        },
      },
      spin: {
        joint: { type: "hinge", at: axle, turn: across, range: "endless" },
        solids: {
          flange: tubeSolid(
            "steel",
            [size.flangeRadius, 0],
            flangeThickness,
            [times(-1, flangeThickness), radius, 0],
            { ...BY_VOLUME, turn: across },
          ),
          pilot: tubeSolid("steel", [pilotRadius, 0], pilotLength, axle, {
            ...BY_VOLUME,
            turn: across,
          }),
        },
        sites: {
          mount: roundContact(pilotRadius, axle, across),
          fastenerMount: pointContact([pilotLength, radius, 0], across),
        },
        ports: { mount: { at: axle, turn: across, fit: boreFit(pilotRadius) } },
      },
    },
    totalKg: params.mass ?? 12,
    drawings: params.drawings,
  });
}
