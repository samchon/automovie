import { CART_CABIN_CONSTRAINTS } from "../../wheeled-carriages/CART_CABIN_CONSTRAINTS";
import { CART_READINGS } from "../../wheeled-carriages/CART_READINGS";
import type { ICartTerms } from "../../wheeled-carriages/ICartTerms";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { minus } from "../mechanism/minus";
import { passageContact } from "../mechanism/passageContact";
import { plus } from "../mechanism/plus";
import { seatContact } from "../mechanism/seatContact";
import { sidePairs } from "../mechanism/sidePairs";
import { times } from "../mechanism/times";
import { CART_SIZE } from "./CART_SIZE";
import type { CartPaint } from "./CartPaint";
import type { ICartOutfit } from "./ICartOutfit";
import type { ICartWheelStock } from "./ICartWheelStock";
import { cartGear } from "./cartGear";

/** Estimated breadth of a hand that closes round a line, metres. */
const HAND = 0.1;

/** The width runs over the hubs. */
const TRACK: ICartTerms = { width: 1, hubLength: -1 };

/** The driver's footboard, which the pole comes under. Its front end closes the length. */
const EDGE = {
  half: { width: 0.5, hubLength: -1, hubGap: -1, benchGap: -1 },
  front: { length: 1, wheelDiameter: -0.5 },
  under: { boxHeight: 1, footDrop: -1, footboard: -1 },
} satisfies Readonly<Record<string, ICartTerms>>;

/**
 * A closed body between the hind axle, which irons hang it on, and the circle that the front wheels
 * turn in. A boot runs from its front over that circle to a post on the front axle and carries the
 * driver's box and footboard.
 *
 * @param spokes How many spokes a front and a hind wheel have.
 */
export function cartCabin(
  spokes: readonly [front: number, hind: number],
  stock: ICartWheelStock,
  paint: CartPaint,
): ICartOutfit {
  const S = CART_SIZE;
  const gear: ICartOutfit = cartGear(
    { track: TRACK, spokes, stock, edge: EDGE, level: true, locked: true },
    paint,
  );
  const coat = { ...BY_VOLUME, color: paint.coachPaint };
  const cloth = { ...BY_VOLUME, color: paint.cloth };
  const iron = { color: paint.metal };
  const block = (low: PartPoint, high: PartPoint): IPartSolid =>
    blockSolid("pine", low, high, coat);

  // The bench and the driver's places are as wide as the footboard ahead of them.
  const bench: PartMeasure = S.noseAcross;
  const inside: PartMeasure = plus(bench, S.benchGap);
  const skin: PartMeasure = times(0.5, S.wall);
  const sole: PartMeasure = minus(S.floorHeight, S.board);
  const roof: PartMeasure = minus(S.height, S.board);
  const lintel: PartMeasure = plus(S.floorHeight, S.doorHeight);
  // From the rear: the bench, a pillar, the door, a pillar and the front wall.
  const back: PartMeasure = plus(times(0.5, S.axleDiameter), S.axleGap);
  const benchBack: PartMeasure = plus(back, S.benchGap);
  const benchFront: PartMeasure = plus(benchBack, S.benchDepth);
  const doorBack: PartMeasure = plus(benchFront, S.pillar);
  const doorFront: PartMeasure = plus(doorBack, S.doorWidth);
  const nose: PartMeasure = plus(doorFront, S.wall, S.pillar);
  // The driver's places, whose boot leaves the front wheels room to turn.
  const deck: PartMeasure = minus(S.boxHeight, S.boxRise);
  const boxBack: PartMeasure = minus(S.wheelbase, times(0.5, S.boxDepth));
  const boxFront: PartMeasure = plus(S.wheelbase, times(0.5, S.boxDepth));
  const tread: PartMeasure = minus(S.boxHeight, S.footDrop);
  const clear: PartMeasure = plus(S.frontWheelDiameter, S.turnGap);
  const post: PartMeasure = times(0.5, S.postDiameter);
  const end: PartMeasure = minus(S.length, times(0.5, S.wheelDiameter));

  const solids: Record<string, IPartSolid> = {
    bodyFloor: block([times(-1, inside), sole, back], [inside, S.floorHeight, nose]),
    bodyRoof: block([times(-1, inside), roof, back], [inside, S.height, nose]),
    // The walls stand on the edges of the floor, half of each outside it.
    bodyBack: block(
      [times(-1, inside), S.floorHeight, minus(back, skin)],
      [inside, roof, plus(back, skin)],
    ),
    bodyFront: block(
      [times(-1, inside), S.floorHeight, minus(nose, skin)],
      [inside, roof, plus(nose, skin)],
    ),
    bench: blockSolid(
      "foamRubber",
      [times(-1, bench), S.floorHeight, benchBack],
      [bench, S.seatHeight, benchFront],
      cloth,
    ),
    box: block([times(-1, bench), deck, boxBack], [bench, S.boxHeight, boxFront]),
    boot: block([times(-1, bench), clear, nose], [bench, deck, boxFront]),
    footboard: block([times(-1, bench), minus(tread, S.footboard), boxFront], [bench, tread, end]),
    // It stands just behind the pivot, so that the pole ahead of it is free to rise.
    kingPost: barSolid(
      "wroughtIron",
      [post, 0],
      [
        0,
        plus(times(0.5, S.frontWheelDiameter), times(0.5, S.axleDiameter)),
        minus(S.wheelbase, post),
      ],
      [0, clear, minus(S.wheelbase, post)],
      iron,
    ),
  };
  const sites: Record<string, IPartContact> = {
    seat: seatContact([times(2, bench), S.benchDepth], [0, S.seatHeight, benchFront]),
    box: seatContact([times(2, bench), S.boxDepth], [0, S.boxHeight, boxFront]),
  };
  const members: Record<string, IPartMember> = {};
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const x: PartMeasure = times(sign, inside);
    /** A panel of a side wall from the rear to the front between two heights. */
    const panel = (from: PartMeasure, to: PartMeasure, low: PartMeasure): IPartSolid =>
      boxSolid(
        "pine",
        [S.wall, minus(roof, low), minus(to, from)],
        [x, times(0.5, plus(low, roof)), times(0.5, plus(from, to))],
        coat,
      );
    solids[`${side}WallBack`] = panel(back, doorBack, S.floorHeight);
    solids[`${side}WallFront`] = panel(doorFront, nose, S.floorHeight);
    solids[`${side}WallHead`] = panel(doorBack, doorFront, lintel);
    // From the hind axle to under the bench's end.
    solids[`${side}HindIron`] = barSolid(
      "wroughtIron",
      [times(0.5, S.ironDiameter), 0],
      [times(sign, bench), minus(S.floorHeight, times(0.5, S.board)), back],
      [times(sign, bench), times(0.5, S.wheelDiameter), 0],
      iron,
    );
    sites[`${side}Aperture`] = passageContact(
      [S.doorWidth, S.doorHeight],
      [x, S.floorHeight, times(0.5, plus(doorBack, doorFront))],
      facing("+y", sign > 0 ? "+z" : "-z"),
    );
    sites[`${side}LineGrip`] = gripContact(
      HAND,
      times(0.5, CART_READINGS.line),
      [
        times(times(0.5, sign), S.lineGripSpacing),
        S.lineGripHeight,
        plus(S.wheelbase, S.lineGripAhead),
      ],
      facing("+y", "+z"),
    );
    members[`${side}Door`] = {
      // On the outer face, so that the opened leaf stands clear of the wall ahead of it.
      joint: {
        type: "hinge",
        at: [times(sign, plus(inside, skin)), S.floorHeight, doorFront],
        turn: facing(sign > 0 ? "-y" : "+y", "-z"),
        range: [0, S.doorSwing],
        home: 0,
      },
      solids: {
        leaf: {
          material: "pine",
          ...coat,
          at: [x, S.floorHeight, doorFront],
          // Its section runs back from the front edge and up from the floor.
          turn: facing("+y", "-z"),
          shape: {
            type: "extrusion",
            outer: rectangle([0, 0], [S.doorWidth, S.doorHeight]),
            holes: [
              rectangle(
                [S.stile, S.sillHeight],
                [minus(S.doorWidth, S.stile), minus(S.doorHeight, S.stile)],
              ),
            ],
            depth: S.wall,
          },
        },
        pane: boxSolid(
          "glass",
          [
            S.pane,
            minus(S.doorHeight, S.stile, S.sillHeight),
            minus(S.doorWidth, times(2, S.stile)),
          ],
          [
            x,
            plus(S.floorHeight, times(0.5, plus(S.sillHeight, minus(S.doorHeight, S.stile)))),
            times(0.5, plus(doorBack, doorFront)),
          ],
          { ...BY_VOLUME, color: paint.glass, opacity: 0.3 },
        ),
      },
    };
  }
  return {
    ...gear,
    solids: { ...gear.solids, ...solids },
    sites,
    members: { ...gear.members, ...members },
    pairs: [...(gear.pairs ?? []), ...sidePairs("Door", "Aperture", "LineGrip")],
    constraints: CART_CABIN_CONSTRAINTS,
  };
}

/** The corners of a rectangle, the first with the lesser coordinates. */
function rectangle(
  low: readonly [PartMeasure, PartMeasure],
  high: readonly [PartMeasure, PartMeasure],
): Readonly<{ x: PartMeasure; y: PartMeasure }>[] {
  return [
    { x: low[0], y: low[1] },
    { x: high[0], y: low[1] },
    { x: high[0], y: high[1] },
    { x: low[0], y: high[1] },
  ];
}
