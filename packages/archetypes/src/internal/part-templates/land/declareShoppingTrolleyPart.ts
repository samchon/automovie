import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeShoppingTrolley as Trolley } from "../../../models/vehicles/land/AutoMovieArchetypeShoppingTrolley";
import { CART_COLORS } from "../../wheeled-carriages/CART_COLORS";
import { CART_MODELS } from "../../wheeled-carriages/CART_MODELS";
import { CART_REFERENCE } from "../../wheeled-carriages/CART_REFERENCE";
import { CART_TROLLEY_CONSTRAINTS } from "../../wheeled-carriages/CART_TROLLEY_CONSTRAINTS";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { catalogued } from "../mechanism/catalogued";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { sidePairs } from "../mechanism/sidePairs";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { CART_PART_UNITS } from "./CART_PART_UNITS";
import { CART_SIZE } from "./CART_SIZE";
import type { CartName } from "./CartName";
import type { CartPaint } from "./CartPaint";
import { trailingCastor } from "./trailingCastor";

/** Wires of the basket side by side across it, along it and up its sides. */
const WIRES: Trolley.IWires = { across: 20, along: 30, up: 11 };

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
  params: Trolley.IPartParams = {},
): IAutoMoviePartAssembly {
  const { castor, rearCastors = "swivel", wires, colors, drawings, ...stated } = params;
  const paint: CartPaint = { ...CART_COLORS, ...colors };
  return declareDrawnPart<CartName>(
    { family: "trolley", units: CART_PART_UNITS, constraints: CART_TROLLEY_CONSTRAINTS },
    sized<CartName>(
      { ...CART_REFERENCE.trolley, ...catalogued(CART_MODELS.castors.trolley, castor) },
      stated,
    ),
    () => trolley(rearCastors === "swivel", { ...WIRES, ...wires }, paint, drawings),
  );
}

function trolley(
  free: boolean,
  wires: Trolley.IWires,
  paint: CartPaint,
  drawings: Trolley.IPartParams["drawings"],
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
  const panel = (low: PartPoint, high: PartPoint, share: typeof FLOOR): IPartSolid =>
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
    ...basketWires(wires, { side, back, front, floor, rim }, paint.wire),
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
  count: Trolley.IWires,
  basket: Readonly<Record<"side" | "back" | "front" | "floor" | "rim", PartMeasure>>,
  color: string,
): Readonly<Record<string, IPartSolid>> {
  const { side, back, front, floor, rim } = basket;
  const half: PartMeasure = times(0.5, CART_SIZE.wire);
  const radii = [half, 0] as const;
  // The first and the last wire of each row lie inside the edges.
  const [left, low, rear] = [minus(side, half), plus(floor, half), plus(back, half)];
  const [high, fore] = [minus(rim, half), minus(front, half)];
  const right: PartMeasure = times(-1, left);
  const row = (many: number, from: PartMeasure, to: PartMeasure): PartMeasure[] =>
    Array.from({ length: many }, (_, index) =>
      plus(from, times(index / (many - 1), minus(to, from))),
    );
  const copies = (...rows: readonly PartPoint[][]): Readonly<Record<string, PartPoint>> =>
    Object.fromEntries(rows.flat().map((at, index) => [`${index}`, at]));
  const [across, along] = [row(count.across, right, left), row(count.along, rear, fore)];
  // The lowest wire of a side is one of the floor's.
  const up = row(count.up, low, high).slice(1);
  const drawn = { weight: { type: "drawing" }, color } as const;
  const zero: PartPoint = [0, 0, 0];
  return {
    wiresAlong: tubeSolid("steel", radii, minus(front, back), zero, {
      ...drawn,
      turn: facing("+z"),
      copies: copies(
        across.map((x) => [x, low, back]),
        up.map((y) => [left, y, back]),
        up.map((y) => [right, y, back]),
      ),
    }),
    wiresAcross: tubeSolid("steel", radii, times(2, side), zero, {
      ...drawn,
      turn: facing("+x"),
      copies: copies(
        along.map((z) => [times(-1, side), low, z]),
        up.map((y) => [times(-1, side), y, fore]),
        up.map((y) => [times(-1, side), y, rear]),
      ),
    }),
    wiresUp: tubeSolid("steel", radii, minus(rim, floor), zero, {
      ...drawn,
      copies: copies(
        along.map((z) => [left, floor, z]),
        along.map((z) => [right, floor, z]),
        across.slice(1, -1).map((x) => [x, floor, fore]),
        across.slice(1, -1).map((x) => [x, floor, rear]),
      ),
    }),
  };
}
