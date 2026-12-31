import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWheelService } from "../../../models/vehicles/land/AutoMovieArchetypeWheelService";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { barSolid } from "../mechanism/barSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { serviceSize } from "./serviceSize";

/**
 * Declare a socket wrench whose origin is the bottom of its hexagonal recess, which meets the
 * face of a fastener, with its bar up along `+Y` clear of the wheel's face.
 */
export function declareServiceWrenchPart(
  params: AutoMovieArchetypeWheelService.IPartParams = {},
): IAutoMoviePartAssembly {
  const size = serviceSize(params);
  const { fastenerHead, socketOuterRadius, socketBack, barRadius } = size;
  const across = facing("+x", "+y");
  const bore: PartMeasure = plus(size.fastenerRadius, size.socketClearance);
  // How far the outward face of the wheel lies beyond the head of its fastener.
  const face: PartMeasure = minus(size.width, size.pilotLength, size.clampThickness, fastenerHead);
  const bar: PartMeasure = plus(face, size.barStandoff);
  /** Six-sided steel along the axle, its radius over the corners. */
  const socket = (from: PartMeasure, length: PartMeasure, inner: PartMeasure): IPartSolid => ({
    material: "steel",
    at: [from, 0, 0],
    turn: across,
    shape: {
      type: "tube",
      segments: 6,
      stations: [
        { y: 0, outer: socketOuterRadius, inner },
        { y: length, outer: socketOuterRadius, inner },
      ],
    },
    ...BY_VOLUME,
  });
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          wall: socket(times(-1, fastenerHead), fastenerHead, bore),
          back: socket(0, socketBack, 0),
          extension: tubeSolid(
            "steel",
            [size.extensionRadius, 0],
            minus(bar, socketBack),
            [socketBack, 0, 0],
            { ...BY_VOLUME, turn: across },
          ),
          bar: barSolid(
            "steel",
            [barRadius, 0],
            [bar, 0, 0],
            [bar, size.barLength, 0],
            BY_VOLUME,
          ),
        },
        sites: {
          drive: { at: [0, 0, 0], turn: across, surface: { type: "round", radius: bore } },
          grip: gripContact(
            size.gripLength,
            barRadius,
            [bar, size.gripPlace, 0],
            facing("+x", "+y"),
          ),
        },
        ports: { drive: { at: [0, 0, 0], turn: across, accepts: "both" } },
      },
    },
    totalKg: params.mass ?? 1.5,
    drawings: params.drawings,
  });
}
