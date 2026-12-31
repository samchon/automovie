import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWheelService } from "../../../../../templates/vehicles/AutoMovieArchetypeWheelService";
import { sidesAlike } from "../../contact-surfaces/sidesAlike";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { contouredRing } from "../mechanism/contouredRing";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { ledgeContact } from "../mechanism/ledgeContact";
import { minus } from "../mechanism/minus";
import { roundContact } from "../mechanism/roundContact";
import { times } from "../mechanism/times";
import { boreFit } from "./boreFit";
import { serviceSize } from "./serviceSize";

/** Declare a tyre on a rim, upright on the floor over its origin, whose seat faces a hub at `X = 0`. */
export function declareServiceWheelPart(
  params: AutoMovieArchetypeWheelService.IPartParams = {},
): IAutoMoviePartAssembly {
  const size = serviceSize(params);
  const { radius, width, shoulder, rimRadius, rimDepth, seatRadius, seatThickness, boreRadius } =
    size;
  const axle: PartPoint = [0, radius, 0];
  const across = facing("+x", "+y");
  /** A ring round the axle by its outline, from its radius and its way out from the hub. */
  const ring = (
    material: IPartSolid["material"],
    share: number,
    outline: readonly (readonly [PartMeasure, PartMeasure])[],
  ): IPartSolid => ({
    material,
    at: axle,
    turn: across,
    shape: { type: "ring", profile: outline.map(([x, y]) => ({ x, y })) },
    ...heft(share),
  });
  const tread: PartMeasure = minus(radius, shoulder);
  const face: PartMeasure = minus(width, shoulder);
  const grip = (side: -1 | 1) =>
    ledgeContact(
      size.wheelGripLength,
      times(2, shoulder),
      [face, radius, times(side, radius)],
      facing(side === 1 ? "+z" : "-z", "+y"),
    );
  const wheel = declareMechanismPart({
    members: {
      body: {
        solids: {
          // A tyre of this size and its rim weigh about the same.
          tyre: {
            ...ring("rubber", 9, [
              [rimRadius, 0],
              [tread, 0],
              [radius, shoulder],
              [radius, face],
              [tread, width],
              [rimRadius, width],
            ]),
            drawing: contouredRing(0.55),
          },
          rim: {
            ...ring("steel", 8, [
              [seatRadius, 0],
              [rimRadius, 0],
              [rimRadius, rimDepth],
              [seatRadius, seatThickness],
            ]),
            drawing: contouredRing(0.4),
          },
          seat: ring("steel", 1, [
            [boreRadius, 0],
            [seatRadius, 0],
            [seatRadius, seatThickness],
            [boreRadius, seatThickness],
          ]),
        },
        sites: {
          mount: roundContact(boreRadius, axle, across),
          leftGrip: grip(1),
          rightGrip: grip(-1),
        },
        ports: {
          mount: { at: axle, turn: across, accepts: "both", fit: boreFit(boreRadius) },
          // The outer face of the seat, on which the fastener clamps.
          fastenerSeat: { at: [seatThickness, radius, 0], turn: across },
        },
      },
    },
    totalKg: params.mass ?? 18,
    drawings: params.drawings,
  });
  return { ...wheel, rig: { ...wheel.rig, symmetries: sidesAlike([["leftGrip", "rightGrip"]], "z") } };
}
