import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWheelbarrow } from "../../../../../templates/vehicles/AutoMovieArchetypeWheelbarrow";
import { CART_BANDS } from "../../wheeled-carriages/CART_BANDS";
import { CART_BARROW_CONSTRAINTS } from "../../wheeled-carriages/CART_BARROW_CONSTRAINTS";
import { CART_COLORS } from "../../wheeled-carriages/CART_COLORS";
import { CART_REFERENCE } from "../../wheeled-carriages/CART_REFERENCE";
import { product } from "../mechanism/product";
import type { IPartSolid } from "../mechanism/IPartSolid";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { middled } from "../mechanism/middled";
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

/** Estimated weight of the tyre, which air fills, against that of all the metal. */
const TYRE = heft(0.2);

/**
 * Declare a barrow whose tray opens upward over one front wheel and two legs, pushed toward `+Z` by
 * the two handles at its back.
 */
export function declareWheelbarrowPart(
  params: AutoMovieArchetypeWheelbarrow.IPartParams = {},
): IAutoMoviePartAssembly {
  const { colors, drawings, ...stated } = params;
  const paint: CartPaint = { ...CART_COLORS, ...colors };
  return declareDrawnPart<CartName>(
    { family: "wheelbarrow", units: CART_PART_UNITS, constraints: CART_BARROW_CONSTRAINTS },
    sized<CartName>(
      { ...CART_REFERENCE.wheelbarrow, ...middled(CART_BANDS.wheelbarrow) },
      stated,
    ),
    () => barrow(paint, drawings),
  );
}

function barrow(
  paint: CartPaint,
  drawings: AutoMovieArchetypeWheelbarrow.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const S = CART_SIZE;
  const { trayHeight, sheet, frameTube, handleHeight, gripLength, trayFloorWidth } = S;
  const steel = { ...BY_VOLUME, color: paint.steel };
  const painted = { ...BY_VOLUME, color: paint.tray };
  const wheel: PartMeasure = times(0.5, S.wheelDiameter);
  const tube: PartMeasure = times(0.5, frameTube);
  const back: PartMeasure = times(-0.5, S.length);
  const axle: PartMeasure = minus(times(0.5, S.length), wheel);
  // The tray's floor, by its front and rear edges along the barrow.
  const floorFront: PartMeasure = minus(axle, S.trayBehind);
  const floorBack: PartMeasure = minus(floorFront, S.trayFloorLength);
  const floorTop: PartMeasure = plus(trayHeight, sheet);
  const brim: PartMeasure = plus(trayHeight, S.trayDepth);
  const mouth: PartMeasure = plus(floorFront, S.trayNose);
  const tail: PartMeasure = minus(mouth, S.trayLength);
  // The rails bend up to the handles just behind the floor that they carry.
  const bend: PartMeasure = minus(floorBack, frameTube);
  const deck: PartMeasure = minus(trayHeight, tube);
  const beside: PartMeasure = plus(times(0.5, S.wheelWidth), S.wheelRoom, tube);
  const spread: PartMeasure = times(0.5, S.frameWidth);
  const grip: PartMeasure = times(0.5, S.gripDiameter);

  /** The corners of a level rectangle, as far to either side. */
  const ring = (y: PartMeasure, x: PartMeasure, from: PartMeasure, to: PartMeasure) => [
    { x: times(-1, x), y, z: from },
    { x, y, z: from },
    { x, y, z: to },
    { x: times(-1, x), y, z: to },
  ];
  /** The walls between two such rectangles, this much inside their outer face. */
  const walls = (inset: PartMeasure) => [
    ring(
      trayHeight,
      minus(times(0.5, trayFloorWidth), inset),
      plus(floorBack, inset),
      minus(floorFront, inset),
    ),
    ring(brim, minus(times(0.5, S.width), inset), plus(tail, inset), minus(mouth, inset)),
  ];
  const rod = (from: PartPoint, to: PartPoint): IPartSolid =>
    barSolid("steel", [tube, minus(tube, S.frameWall)], from, to, steel);

  const solids: Record<string, IPartSolid> = {
    tray: blockSolid(
      "steel",
      [times(-0.5, trayFloorWidth), trayHeight, floorBack],
      [times(0.5, trayFloorWidth), floorTop, floorFront],
      painted,
    ),
    trayWalls: {
      material: "steel",
      ...painted,
      at: [0, 0, 0],
      shape: { type: "loft", closed: true, outer: walls(0), inner: walls(sheet) },
    },
    axle: tubeSolid("steel", [tube, 0], times(2, beside), [times(-1, beside), wheel, axle], {
      ...steel,
      turn: facing("+x"),
    }),
  };
  for (const [name, sign] of [["Left", 1], ["Right", -1]] as const) {
    const knee: PartPoint = [times(sign, spread), deck, bend];
    const nose: PartPoint = [times(sign, beside), wheel, axle];
    const hand: PartMeasure = product(times(0.5, sign), S.handleSpacing);
    solids[`rail${name}`] = rod(nose, knee);
    solids[`handle${name}`] = rod(knee, [hand, handleHeight, plus(back, gripLength)]);
    solids[`grip${name}`] = tubeSolid(
      "rubber",
      [grip, 0],
      gripLength,
      [hand, handleHeight, back],
      { color: paint.rubber, turn: facing("+z") },
    );
    solids[`leg${name}`] = rod([times(sign, spread), 0, bend], knee);
    // From the leg's foot forward to the middle of the rail.
    solids[`stay${name}`] = rod(
      [times(sign, spread), frameTube, bend],
      [
        product(times(0.5, sign), plus(beside, spread)),
        times(0.5, plus(wheel, deck)),
        times(0.5, plus(axle, bend)),
      ],
    );
    // Beside the wheel up to the brim of the tray's nose.
    solids[`brace${name}`] = rod(nose, [times(sign, beside), brim, mouth]);
  }
  const hold = (sign: 1 | -1) =>
    gripContact(
      gripLength,
      grip,
      [product(times(0.5, sign), S.handleSpacing), handleHeight, plus(back, times(0.5, gripLength))],
      facing("+y", "+z"),
    );
  const turn = facing("+x", "+z");
  const round = (width: PartMeasure): PartPoint => [times(-0.5, width), wheel, axle];
  const seat: PartMeasure = minus(wheel, S.tyreDepth);
  return declareMechanismPart({
    members: {
      body: {
        solids,
        sites: {
          leftGrip: hold(1),
          rightGrip: hold(-1),
          load: padContact(
            [minus(trayFloorWidth, times(2, sheet)), minus(S.trayFloorLength, times(2, sheet))],
            [0, floorTop, times(0.5, plus(floorBack, floorFront))],
            facing("+y"),
          ),
        },
      },
      wheelSpin: {
        joint: { type: "hinge", at: [0, wheel, axle], turn, range: "endless" },
        solids: {
          tyre: tubeSolid("rubber", [wheel, seat], S.wheelWidth, round(S.wheelWidth), {
            ...TYRE,
            color: paint.rubber,
            turn,
          }),
          // A pressed disc between the tyre and the axle that it turns on.
          rim: tubeSolid("steel", [seat, tube], S.rimWidth, round(S.rimWidth), {
            ...steel,
            turn,
          }),
        },
        ports: { wheelSpinMark: { at: [0, wheel, plus(axle, wheel)], turn } },
        treads: {
          wheelSpinRoad: {
            at: round(S.wheelWidth),
            turn,
            radius: wheel,
            width: S.wheelWidth,
            material: "rubber",
          },
        },
      },
    },
    pairs: sidePairs("Grip"),
    totalKg: S.mass,
    ...(drawings === undefined ? {} : { drawings }),
  });
}
