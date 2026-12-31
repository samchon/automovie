import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeShoppingTrolley } from "../../../../../templates/vehicles/AutoMovieArchetypeShoppingTrolley";
import { figureOptions } from "../../authored-measures/figureOptions";
import { CART_COLORS } from "../../wheeled-carriages/CART_COLORS";
import { CART_MODELS } from "../../wheeled-carriages/CART_MODELS";
import { CART_REFERENCE } from "../../wheeled-carriages/CART_REFERENCE";
import { CART_TROLLEY_CONSTRAINTS } from "../../wheeled-carriages/CART_TROLLEY_CONSTRAINTS";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartFixture } from "../mechanism/IPartFixture";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { rodRow } from "../mechanism/rodRow";
import { sidePairs } from "../mechanism/sidePairs";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { CART_PART_UNITS } from "./CART_PART_UNITS";
import { CART_SIZE } from "./CART_SIZE";
import type { CartName } from "./CartName";
import type { CartPaint } from "./CartPaint";
import { trailingCastor } from "./trailingCastor";

/** Estimated weight of the floor, a side and an end of the basket against that of the frame. */
const [FLOOR, SIDE, END] = [heft(0.3), heft(0.1), heft(0.07)];

/** The castors, whose first letters are in capitals where they follow another name. */
const CASTORS = [
  ["frontLeft", 1, 1],
  ["frontRight", -1, 1],
  ["rearLeft", 1, -1],
  ["rearRight", -1, -1],
] as const;

/**
 * Declare a basket of wire over a frame of tubes on four castors, with an arm on each side to the
 * one bar across its back by which it is pushed toward `+Z`.
 */
export function declareShoppingTrolleyPart(
  params: AutoMovieArchetypeShoppingTrolley.IPartParams = {},
): IAutoMoviePartAssembly {
  const { castor, rearCastors = "swivel", wires, colors, drawings, ...stated } = params;
  const paint: CartPaint = { ...CART_COLORS, ...colors };
  return declareDrawnPart<CartName>(
    {
      family: "trolley",
      units: CART_PART_UNITS,
      constraints: CART_TROLLEY_CONSTRAINTS,
      choices: {
        castor: { value: castor ?? "mm100", options: figureOptions<CartName>(CART_MODELS.castors.trolley) },
        rearCastors: { value: rearCastors, options: { fixed: {}, swivel: {} } },
      },
    },
    sized<CartName>(CART_REFERENCE.trolley, stated),
    () => trolley(rearCastors === "swivel", wires ?? {}, paint, drawings),
  );
}

function trolley(
  free: boolean,
  wires: Partial<AutoMovieArchetypeShoppingTrolley.IWires>,
  paint: CartPaint,
  drawings: AutoMovieArchetypeShoppingTrolley.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const S = CART_SIZE;
  const { width, handleHeight, handleSpacing, castorSetback, wire } = S;
  const steel = { ...BY_VOLUME, color: paint.steel };
  const grip: PartMeasure = times(0.5, S.gripDiameter);
  const tube: PartMeasure = times(0.5, S.frameTube);
  // The basket and the frame run from the front to the gap before the bar.
  const front: PartMeasure = times(0.5, S.length);
  const back: PartMeasure = minus(S.rearGap, front);
  const side: PartMeasure = times(0.5, width);
  const beside: PartMeasure = minus(side, S.castorInset);
  // The frame lies on the castors, and the basket's rim under the bar.
  const under: PartMeasure = plus(S.wheelDiameter, S.castorRise);
  const deck: PartMeasure = plus(under, tube);
  const rim: PartMeasure = minus(handleHeight, grip, S.rimDrop);
  const floor: PartMeasure = minus(rim, S.basketDepth);
  const top: PartMeasure = plus(floor, wire);
  const bar: PartMeasure = minus(grip, front);
  const rod = (from: PartPoint, to: PartPoint, radius: PartMeasure = tube): IPartSolid =>
    barSolid("steel", [radius, 0], from, to, steel);
  // What lies in the basket meets these panels, and what shows is the wire on them.
  const panel = (low: PartPoint, high: PartPoint, share: ReturnType<typeof heft<number>>): IPartSolid =>
    blockSolid("steel", low, high, { ...share, opacity: 0 });

  const solids: Record<string, IPartSolid> = {
    basketFloor: panel([times(-1, side), floor, back], [side, top, front], FLOOR),
    basketLeft: panel([minus(side, wire), top, back], [side, rim, front], SIDE),
    basketRight: panel([times(-1, side), top, back], [minus(wire, side), rim, front], SIDE),
    basketFront: panel(
      [minus(wire, side), top, minus(front, wire)],
      [minus(side, wire), rim, front],
      END,
    ),
    basketBack: panel(
      [minus(wire, side), top, back],
      [minus(side, wire), rim, plus(back, wire)],
      END,
    ),
    railFront: rod(
      [times(-1, beside), deck, minus(front, tube)],
      [beside, deck, minus(front, tube)],
    ),
    railRear: rod([times(-1, beside), deck, plus(back, tube)], [beside, deck, plus(back, tube)]),
    handle: tubeSolid(
      "steel",
      [grip, 0],
      handleSpacing,
      [times(-0.5, handleSpacing), handleHeight, bar],
      { ...BY_VOLUME, color: paint.handle, turn: facing("+x") },
    ),
  };
  for (const [name, sign] of [["Left", 1], ["Right", -1]] as const) {
    const x: PartMeasure = times(sign, beside);
    solids[`rail${name}`] = rod([x, deck, back], [x, deck, front]);
    solids[`upright${name}`] = rod([x, deck, plus(back, tube)], [x, floor, plus(back, tube)]);
    // From the basket's rear corner, a bar's radius in from its side.
    solids[`arm${name}`] = rod(
      [times(sign, minus(side, grip)), rim, back],
      [times(sign, minus(times(0.5, handleSpacing), grip)), handleHeight, bar],
      grip,
    );
  }
  const members: Record<string, IPartMember> = {};
  for (const [name, x, z] of CASTORS) {
    const turns: boolean = z === 1 || free;
    const castor = trailingCastor(
      {
        x: times(x, beside),
        z: z === 1 ? minus(front, castorSetback) : plus(back, castorSetback),
        under,
        radius: times(0.5, S.wheelDiameter),
        width: S.castorWidth,
        leg: S.castorLeg,
        trail: S.castorTrail,
        toward: -1,
        swivel: turns ? `${name}Swivel` : null,
        roll: `${name}Spin`,
      },
      { fork: steel, tread: { color: paint.rubber } },
    );
    Object.assign(solids, castor.fixed);
    Object.assign(members, castor.members);
  }
  const hold = (share: number, length: PartMeasure) =>
    gripContact(length, grip, [times(share, handleSpacing), handleHeight, bar], facing("+y"));
  const swivels = (free ? ["front", "rear"] : ["front"]).map(
    (end) => [`${end}LeftSwivel`, `${end}RightSwivel`] as const,
  );
  return declareMechanismPart({
    members: {
      body: {
        solids,
        sites: {
          grip: hold(0, handleSpacing),
          leftGrip: hold(0.25, times(0.5, handleSpacing)),
          rightGrip: hold(-0.25, times(0.5, handleSpacing)),
          load: padContact(
            [minus(width, times(2, wire)), minus(front, back, times(2, wire))],
            [0, top, times(0.5, plus(front, back))],
            facing("+y"),
          ),
        },
      },
      ...members,
    },
    fixtures: basketWires(wires, { side, back, front, floor, rim }, paint.wire, drawings),
    pairs: [
      ["frontLeftSpin", "frontRightSpin"],
      ["rearLeftSpin", "rearRightSpin"],
      ...swivels,
      ...sidePairs("Grip"),
    ],
    opposed: swivels.flat(),
    totalKg: S.mass,
    ...(drawings === undefined ? {} : { drawings }),
  });
}

/** The drawn wires over the floor and the four sides of a basket, which weigh nothing. */
function basketWires(
  count: Partial<AutoMovieArchetypeShoppingTrolley.IWires>,
  basket: Readonly<Record<"side" | "back" | "front" | "floor" | "rim", PartMeasure>>,
  color: string,
  drawings: AutoMovieArchetypeShoppingTrolley.IPartParams["drawings"],
): Readonly<Record<string, IPartFixture>> {
  const { side, back, front, floor, rim } = basket;
  const { wire, wirePitch } = CART_SIZE;
  const radius = times(0.5, wire);
  const left = minus(side, radius);
  const right = times(-1, left);
  const rear = plus(back, radius);
  const fore = minus(front, radius);
  const low = plus(floor, radius);
  const high = minus(rim, radius);
  const width = times(2, side);
  const length = minus(front, back);
  const rise = minus(rim, floor);
  const spans = { across: minus(width, wire), along: minus(length, wire), up: minus(rise, wire) };
  const row = (
    name: "wiresAlong" | "wiresAcross" | "wiresUp",
    run: PartMeasure,
    axis: keyof AutoMovieArchetypeShoppingTrolley.IWires,
    space: "between" | "start",
  ) => {
    const n = count[axis];
    return rodRow({
      name, material: "steel", radius, length: run, span: spans[axis], pitch: wirePitch,
      count: n === undefined || space === "between" ? n : minus(n, 1),
      space, color, weight: { type: "drawing" }, drawing: drawings?.[`body-${name}`],
    });
  };
  // The floor includes its edges. Each side starts at the rim and stops before the floor.
  const sides = row("wiresAlong", length, "up", "start");
  const ends = row("wiresAcross", width, "up", "start");
  const across = row("wiresUp", rise, "across", "start");
  const along = row("wiresUp", rise, "along", "start");
  const west = times(-1, side);
  const downSide = facing("+z", "-y");
  const downEnd = facing("+x", "-y");
  return {
    floorAlong: {
      part: row("wiresAlong", length, "across", "between"),
      by: { at: [right, low, back], turn: facing("+z") },
    },
    floorAcross: {
      part: row("wiresAcross", width, "along", "between"),
      by: { at: [west, low, rear], turn: facing("+x") },
    },
    leftWires: { part: sides, by: { at: [left, high, back], turn: downSide } },
    rightWires: { part: sides, by: { at: [right, high, back], turn: downSide } },
    frontWires: { part: ends, by: { at: [west, high, fore], turn: downEnd } },
    rearWires: { part: ends, by: { at: [west, high, rear], turn: downEnd } },
    // Walk the perimeter once. Every corner belongs to the row starting there.
    rearUprights: { part: across, by: { at: [right, floor, rear] } },
    leftUprights: { part: along, by: { at: [left, floor, rear], turn: facing("+y", "+z") } },
    frontUprights: { part: across, by: { at: [left, floor, fore], turn: facing("+y", "-x") } },
    rightUprights: { part: along, by: { at: [right, floor, fore], turn: facing("+y", "-z") } },
  };
}
