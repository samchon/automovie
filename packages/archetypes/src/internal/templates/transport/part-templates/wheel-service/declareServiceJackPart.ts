import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeWheelService } from "../../../../../templates/vehicles/AutoMovieArchetypeWheelService";
import { quotient } from "../../authored-measures/quotient";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { following } from "../mechanism/following";
import { gripContact } from "../mechanism/gripContact";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import { serviceSize } from "./serviceSize";

/**
 * Declare a rack in a square guide, which a crank about `+Z` winds up by the circumference of its
 * pinion in each turn.
 */
export function declareServiceJackPart(
  params: AutoMovieArchetypeWheelService.IPartParams = {},
): IAutoMoviePartAssembly {
  const { jackRise = AutoMovieArchetypeWheelService.REFERENCE.jackRise } = params;
  const size = serviceSize(params);
  const { baseThickness, guideHeight, guideOpening, guideWall, rackWidth, rackFoot } = size;
  const { saddleWidth, saddleThickness, shaftHeight, crankReach, crankGripLength, jackLift } = size;
  // Level with the underside of the hub's carrier on the same floor.
  const top: PartMeasure = minus(size.radius, size.carrierDrop);
  const under: PartMeasure = minus(top, saddleThickness);
  const face: PartMeasure = plus(times(0.5, guideOpening), guideWall);
  const wall: PartMeasure = times(0.5, plus(guideOpening, guideWall));
  const guide: PartMeasure = plus(baseThickness, times(0.5, guideHeight));
  const crank: PartMeasure = plus(face, size.shaftLength);
  const handle: PartPoint = [crankReach, shaftHeight, plus(crank, times(0.5, crankGripLength))];
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          foot: boxSolid(
            "steel",
            [size.baseWidth, baseThickness, size.baseDepth],
            [0, times(0.5, baseThickness), 0],
            BY_VOLUME,
          ),
          guideSide: boxSolid(
            "steel",
            [guideWall, guideHeight, times(2, face)],
            [0, 0, 0],
            {
              ...BY_VOLUME,
              copies: { left: [wall, guide, 0], right: [times(-1, wall), guide, 0] },
            },
          ),
          guideEnd: boxSolid("steel", [guideOpening, guideHeight, guideWall], [0, 0, 0], {
            ...BY_VOLUME,
            copies: { front: [0, guide, wall], rear: [0, guide, times(-1, wall)] },
          }),
        },
      },
      lift: {
        joint: {
          type: "slide",
          at: [0, rackFoot, 0],
          turn: facing("+y"),
          range: [0, jackLift],
          drive: "follower",
        },
        solids: {
          rack: boxSolid(
            "steel",
            [rackWidth, minus(under, rackFoot), rackWidth],
            [0, times(0.5, plus(under, rackFoot)), 0],
            BY_VOLUME,
          ),
          saddle: boxSolid(
            "steel",
            [saddleWidth, saddleThickness, saddleWidth],
            [0, minus(top, times(0.5, saddleThickness)), 0],
            BY_VOLUME,
          ),
        },
        sites: { mount: padContact([saddleWidth, saddleWidth], [0, top, 0], facing("+y")) },
      },
      turn: {
        joint: {
          type: "hinge",
          at: [0, shaftHeight, crank],
          turn: facing("+z", "+x"),
          range: [0, times(360, quotient(jackLift, jackRise))],
        },
        solids: {
          shaft: barSolid(
            "steel",
            [size.shaftRadius, 0],
            [0, shaftHeight, face],
            [0, shaftHeight, crank],
            BY_VOLUME,
          ),
          arm: barSolid(
            "steel",
            [size.crankArmRadius, 0],
            [0, shaftHeight, crank],
            [crankReach, shaftHeight, crank],
            BY_VOLUME,
          ),
          handle: barSolid(
            "rubber",
            [size.crankGripRadius, 0],
            [crankReach, shaftHeight, crank],
            [crankReach, shaftHeight, plus(crank, crankGripLength)],
          ),
        },
        sites: {
          grip: gripContact(crankGripLength, size.crankGripRadius, handle, facing("+x", "+z")),
        },
      },
    },
    couplings: [following("lift", "turn", quotient(jackRise, 360))],
    totalKg: params.mass ?? 3,
    drawings: params.drawings,
  });
}
