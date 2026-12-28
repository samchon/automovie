import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import { PERIOD_GUN_DRESS } from "../firearm-geometry/PERIOD_GUN_DRESS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { rodBetween } from "../object-parts/rodBetween";
import type { IStagePeriodGunPartBuild } from "../stage-prop-geometry/IStagePeriodGunPartBuild";
import type { IPropPieces } from "../stage-prop-parts/IPropPieces";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { boredBarrel } from "./boredBarrel";
import { gunTrigger } from "./gunTrigger";
import { taperedStock } from "./taperedStock";

type Measure = IObjectPart.Measure;

const { plus, less, times, least } = MEASURE;

/**
 * An inert period long-arm along `+Z` from its butt plate, the barrel's line through the origin:
 * the stock, which tapers from the butt to the wrist, the wrist, the fore-stock and the bored
 * barrel, with the trigger under them.
 *
 * @param size Its sizes, metres, and its mass, kilograms, unless it weighs by its matter.
 * @param build The measures of its build, metres.
 * @param lock Its lock, and its ramrod if it has one.
 * @param channel The ramrod's channel in the fore-stock: its radius, and its line below the
 *   barrel's, metres.
 */
export function declarePeriodGunPart(
  {
    size,
    kg,
  }: {
    readonly size: Readonly<Record<"length" | "barrel" | "depth" | "width", Measure>>;
    readonly kg: number | undefined;
  },
  build: IStagePeriodGunPartBuild,
  lock: IPropPieces,
  channel?: { readonly radius: number; readonly below: number },
): IAutoMoviePartAssembly {
  const { length, barrel, depth, width } = size;
  const { butt, wristRadius, wristDrop, foreDrop } = build;
  const wood = { matter: "wood" } as const;
  const breech: Measure = less(length, barrel);
  const wrist: number = build.pull - build.handRoom;
  const middle: Measure = less(build.comb, times(0.5, depth));
  // The fore-stock's upper face lies in the barrel's wall, clear of its bore.
  const bed: number = -0.5 * (build.radius + 0.5 * build.bore);
  const reach: Measure = less(barrel, build.foreShort);
  const foreWidth: Measure = times(build.foreWidth, width);
  const fore = (from: number, to: number, wide: Measure, x: Measure): IObjectPart.IPiece =>
    boxPiece([wide, to - from, reach], {
      ...wood,
      at: [x, 0.5 * (from + to), plus(breech, times(0.5, reach))],
    });
  const cheek = (side: 1 | -1, radius: number, floor: number): IObjectPart.IPiece =>
    fore(
      floor,
      bed,
      less(times(0.5, foreWidth), radius),
      times(0.5 * side, plus(times(0.5, foreWidth), radius)),
    );
  const floor: number = channel === undefined ? bed : -channel.below - channel.radius;
  const tube = boredBarrel({
    calibre: build.bore,
    radius: build.radius,
    plug: build.plug,
    length: barrel,
    y: 0,
    z: breech,
  });
  const trigger = gunTrigger(
    { y: -build.triggerDrop, z: build.pull },
    build.triggerTravel,
    build.trigger,
  );
  // The other hand's place reaches both ways to the nearer end of the fore-stock.
  const hold: Measure = times(build.foreAt, barrel);
  const pieces: Readonly<Record<string, IObjectPart.IPiece>> = {
    butt: boxPiece([width, depth, butt], {
      ...wood,
      at: [0, middle, 0.5 * butt],
      bevel: times(build.chamfer, width),
    }),
    stock: taperedStock(
      { y: middle, z: butt, width, height: depth, cut: times(build.chamfer, width) },
      {
        y: -wristDrop,
        z: wrist,
        width: 2 * wristRadius,
        height: 2 * wristRadius,
        cut: 0.5 * wristRadius,
      },
      wood,
    ),
    wrist: rodBetween(wristRadius, [0, -wristDrop, wrist], [0, -0.5 * wristDrop, breech], wood),
    "fore-stock": fore(-foreDrop, floor, foreWidth, 0),
    ...(channel !== undefined
      ? {
          "fore-left": cheek(1, channel.radius, floor),
          "fore-right": cheek(-1, channel.radius, floor),
        }
      : {}),
    barrel: tube.piece,
    ...trigger.pieces,
    ...lock.pieces,
  };
  return declareObjectPart({
    ...(kg !== undefined ? { kg } : {}),
    pieces: dressPieces(pieces, PERIOD_GUN_DRESS),
    moves: { ...trigger.moves, ...lock.moves },
    sites: {
      ...trigger.sites,
      ...lock.sites,
      grip: bodyGrip(
        [0, -0.75 * wristDrop - build.gripDrop, times(0.5, plus(wrist, breech))],
        "y-z",
        build.gripLength,
        wristRadius,
        wood,
      ),
      foreEnd: {
        ...bodyGrip(
          [0, 0.5 * (bed - foreDrop), plus(breech, hold)],
          "z-y",
          times(2, least(hold, less(reach, hold))),
          0.5 * build.foreHold,
          wood,
        ),
        holds: { turnX: { type: "open" } },
      },
      butt: {
        ...wood,
        at: [0, middle, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "rectangle", width, depth },
      },
      mouth: {
        at: [0, 0, length],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "round", radius: tube.bore },
        depth: less(barrel, build.plug),
      },
      // The swivels hang under the fore-stock's front and the butt's toe.
      slingFront: {
        at: [0, -foreDrop, less(plus(breech, reach), build.slingBack)],
        turn: OBJECT_TURNS.X_TO_POS_Z_DOWN,
        surface: { type: "point" },
      },
      slingRear: {
        at: [0, less(build.comb, depth), 0.5 * butt],
        turn: OBJECT_TURNS.X_TO_POS_Z_DOWN,
        surface: { type: "point" },
      },
    },
    rig: { couplings: lock.couplings },
  });
}
