import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeCableCar } from "../../../models/vehicles/rail/AutoMovieArchetypeCableCar";
import { CABLE_CAR_ENDS } from "../../cable-car/CABLE_CAR_ENDS";
import { sidesAlike } from "../../contact-surfaces/sidesAlike";
import { product } from "../mechanism/product";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import { CLEAR_PANE } from "../mechanism/CLEAR_PANE";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { barSolid } from "../mechanism/barSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { cornerCopies } from "../mechanism/cornerCopies";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { following } from "../mechanism/following";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { seatContact } from "../mechanism/seatContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";

/** Thickness of a window of acrylic and of a board of a bench, metres. */
const PANE: number = 0.005;
const BOARD: number = 0.015;

/**
 * Declare a cabin that swings along the cable on the hanger under its grip, with two benches that
 * face each other and a door of two leaves on its `+X` side.
 */
export function declareCableCarPart(params: AutoMovieArchetypeCableCar.IPartParams = {}): IAutoMoviePartAssembly {
  const { build, drawings, ...stated } = params;
  const { swing, grip } = { ...AutoMovieArchetypeCableCar.BUILD, ...build };
  const size = sized<AutoMovieArchetypeCableCar.Dimension>(AutoMovieArchetypeCableCar.REFERENCE, stated);
  const { hangerDiameter, cabinLength, cabinWidth, wall, sill, doorWidth, seatHeight } = size;
  const { seatDepth } = size;
  const roof: PartMeasure = times(-1, size.hangerLength);
  const bottom: PartMeasure = minus(roof, size.cabinHeight);
  const floor: PartMeasure = plus(bottom, wall);
  const room: PartMeasure = minus(size.cabinHeight, times(2, wall));
  const pane: PartMeasure = minus(room, sill);
  const inside: PartMeasure = minus(cabinLength, times(2, wall));
  const across: PartMeasure = minus(cabinWidth, times(2, wall));
  const beside: PartMeasure = times(0.5, minus(inside, doorWidth));
  const leaf: PartMeasure = times(0.5, doorWidth);
  // The middles of the walls, and the inside of those at the ends.
  const x: PartMeasure = times(0.5, minus(cabinWidth, wall));
  const z: PartMeasure = times(0.5, minus(cabinLength, wall));
  const end: PartMeasure = times(0.5, inside);
  const middle: PartMeasure = plus(floor, times(0.5, room));
  const low: PartMeasure = plus(floor, times(0.5, sill));
  const high: PartMeasure = plus(floor, sill, times(0.5, pane));
  const sitting: PartMeasure = plus(floor, seatHeight);
  const solids: Record<string, IPartSolid> = {
    bar: barSolid("steel", [times(0.5, hangerDiameter), 0], [0, roof, 0], [0, 0, 0], BY_VOLUME),
    roof: boxSolid(
      "aluminium",
      [cabinWidth, wall, cabinLength],
      [0, minus(roof, times(0.5, wall)), 0],
      BY_VOLUME,
    ),
    deck: boxSolid(
      "aluminium",
      [cabinWidth, wall, cabinLength],
      [0, plus(bottom, times(0.5, wall)), 0],
      BY_VOLUME,
    ),
    post: boxSolid("aluminium", [wall, room, wall], [0, 0, 0], {
      ...BY_VOLUME,
      copies: cornerCopies(x, z, middle),
    }),
    blindPanel: boxSolid("aluminium", [wall, sill, inside], [times(-1, x), low, 0], BY_VOLUME),
    blindPane: boxSolid("acrylic", [PANE, pane, inside], [times(-1, x), high, 0], CLEAR_PANE),
  };
  const leaves: Record<string, IPartMember> = {};
  const outside: PartMeasure = times(0.5, cabinWidth);
  for (const [name, sign] of [
    ["front", 1],
    ["rear", -1],
  ] as const) {
    solids[`${name}Panel`] = boxSolid(
      "aluminium",
      [across, sill, wall],
      [0, low, times(sign, z)],
      BY_VOLUME,
    );
    solids[`${name}Pane`] = boxSolid(
      "acrylic",
      [across, pane, PANE],
      [0, high, times(sign, z)],
      CLEAR_PANE,
    );
    // What stands between the doorway and the corner.
    const side: PartMeasure = times(sign, minus(end, times(0.5, beside)));
    solids[`${name}SidePanel`] = boxSolid("aluminium", [wall, sill, beside], [x, low, side], BY_VOLUME);
    solids[`${name}SidePane`] = boxSolid(
      "acrylic",
      [PANE, pane, beside],
      [x, high, side],
      CLEAR_PANE,
    );
    solids[`${name}Bench`] = boxSolid(
      "birch",
      [across, BOARD, seatDepth],
      [0, minus(sitting, times(0.5, BOARD)), times(sign, minus(end, times(0.5, seatDepth)))],
    );
    solids[`${name}BenchFront`] = boxSolid(
      "birch",
      [across, minus(seatHeight, BOARD), BOARD],
      [
        0,
        plus(floor, times(0.5, minus(seatHeight, BOARD))),
        times(sign, minus(end, seatDepth, times(-0.5, BOARD))),
      ],
    );
    leaves[`${name}Door`] = {
      on: "hanger",
      joint: {
        type: "slide",
        at: [plus(outside, wall), middle, 0],
        turn: facing(sign === 1 ? "+z" : "-z"),
        range: [0, leaf],
        drive: sign === 1 ? undefined : "follower",
      },
      solids: {
        leaf: boxSolid(
          "acrylic",
          [wall, room, leaf],
          [plus(outside, times(0.5, wall)), middle, product(times(0.5, sign), leaf)],
          { ...BY_VOLUME, ...CLEAR_PANE },
        ),
      },
      // The middle of the edge by which the two leaves meet.
      ports: { [`${name}DoorMark`]: { at: [plus(outside, wall), middle, 0] } },
    };
  }
  const car = declareMechanismPart({
    members: {
      body: {
        solids: {
          grip: boxSolid(
            "steel",
            [
              times(grip.width, hangerDiameter),
              times(grip.height, hangerDiameter),
              times(grip.depth, hangerDiameter),
            ],
            [0, 0, 0],
            BY_VOLUME,
          ),
        },
      },
      hanger: {
        joint: { type: "hinge", at: [0, 0, 0], turn: facing("+x"), range: [times(-1, swing), swing] },
        solids,
        sites: {
          inside: padContact(
            [across, minus(inside, times(2, seatDepth))],
            [0, floor, 0],
            facing("+y"),
          ),
          frontSeat: seatContact(
            [across, seatDepth],
            [0, sitting, minus(end, seatDepth)],
            facing("+y", "-x"),
          ),
          rearSeat: seatContact([across, seatDepth], [0, sitting, minus(seatDepth, end)]),
        },
      },
      ...leaves,
    },
    couplings: [following("rearDoor", "frontDoor")],
    totalKg: size.mass,
    drawings,
  });
  return {
    ...car,
    rig: {
      ...car.rig,
      symmetries: sidesAlike(CABLE_CAR_ENDS, "z", [{ of: "hanger" }]),
    },
  };
}
