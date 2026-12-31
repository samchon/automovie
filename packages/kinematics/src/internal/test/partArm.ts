import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { drawChain } from "./drawChain";
import { stateBodies } from "./stateBodies";
import { atMoment } from "./trial/atMoment";
import { onBody } from "./trial/onBody";
import { spanOf } from "./trial/spanOf";

/**
 * An arm whose first link comes off at 0.5 s, inside of the one entry from 0 to 1 s that names it.
 *
 * Nothing turns. The root goes along `+X` all the time and the link along `+Z` once it is off, each evenly. So a
 * point of the link has the speed of the root before and that of the link after.
 *
 * @param rootSpeed Metres per second.
 * @param linkSpeed Metres per second.
 */
export function partArm(rootSpeed: number, linkSpeed: number): partArm.IParted {
  const { staging, seconds } = stateBodies({
    bodies: [{ rig: drawChain("arm", [{ length: 0.5 }, { length: 0.4 }]) }],
    statements: [{
      type: "goal", id: "place", when: spanOf(atMoment("start"), atMoment("last")),
      aim: {
        type: "frame", in: { type: "world" }, frame: onBody("arm", "link-1"),
        hold: { x: { type: "bounded", least: -10, most: 10 } },
      },
    }],
  });
  const interval = { start: 0, end: 1 };
  const off = { start: 0.5, end: 1 };
  const x: number = rootSpeed / 2;
  return {
    staging,
    schedule: { seconds, phases: [], missed: [] },
    goal: staging.statements.find(({ statement }) => statement.type === "goal")!,
    frame: {
      type: "fixed", body: 0, link: 1, site: -1,
      transform: { position: { x: 0, y: 0.1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
    pieces: [{
      body: 0, interval, holder: -1, coordinates: [null, null], still: new Float64Array(2),
      place: lineCurve("place", 0, 1, [0, 0, 0], [rootSpeed, 0, 0]),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      parted: [{
        link: 1,
        place: lineCurve("place", off.start, off.end, [x, 0, 0], [x, 0, linkSpeed / 2]),
        attitude: standCurve("attitude", [0, 0, 0, 1], off),
      }],
    }],
  };
}
export namespace partArm {
  /** The arm, its movement and a frame on the link that comes off. */
  export interface IParted {
    /** The staging as it was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** Its seconds. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /** One entry for the arm. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** A frame on the link that comes off. */
    readonly frame: IAutoMovieResolvedFrameFixed;

    /** A goal that names the link. */
    readonly goal: IAutoMovieResolvedStatement;
  }
}
