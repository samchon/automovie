import type { AutoMovieHumanSide, IAutoMovieFrameMass, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { beat } from "../../../internal/whole-body/beat";
import { promised } from "./promised";
import { sized } from "../../../internal/whole-body/sized";
import { bounded } from "../../../internal/statement/bounded";

/**
 * The person `a` stands, crouches, hops as high as stated and lands with both feet where they
 * stood: the act `hop` with the moments `low`, `takeoff`, `apex`, `touchdown`, `absorbed` and
 * `settled`, and what is promised of it.
 */
export function hopping({ crouches, sinks, pushes, apex, settles, turns }: hopping.IHop): readonly IAutoMovieStagingStatement[] {
  const root = held(onPart("a"), STAGE_START);
  const hips = (y: sized.ILength): IAutoMovieMotionPlacing => ({ frame: onPart("a"), in: root, place: { x: 0, y, z: 0 }, facing: 0, spread: { distance: 0.03, angle: 5 } });
  const [still, sunk] = crouches;
  const half: number = hopping.airtime(apex) / 2;
  const mass: IAutoMovieFrameMass = { type: "mass", bodies: ["a"] };
  const above = (part: string) => ({ type: "distance" as const, from: onPart("ground", "top"), to: onPart("a", part), along: UP });
  return [
    AutoMovieMotionPassage.course({
      id: "hop", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: "low" }, { bodies: ["a"], from: "settled", to: null }],
      beats: [
        beat("still", still, { root: hips(0), sets: "begin" }), beat("low", sunk, { root: hips(sized.times(sinks, -1)), sets: "still" }), beat("takeoff", pushes),
        beat("apex", half, { sets: "takeoff", named: SIDES.map((side) => ({ frame: onPart("a", `${side}Sole`), in: { type: "world" }, place: { y: apex + 0.03 }, spread: { distance: 0.05, angle: 10 } })) }),
        beat("touchdown", half, turns === undefined ? {} : { turns: { from: "takeoff", frame: onPart("a"), in: { type: "world" }, axis: UP, count: turns, hold: { turnX: bounded(12), turnY: bounded(12), turnZ: bounded(12) } } }), beat("absorbed", settles / 2, { root: hips(sized.times(sinks, -0.5)), sets: "touchdown" }), beat("settled", settles / 2, { root: hips(0) }),
      ],
      contacts: SIDES.flatMap((side) => [
        // The heels leave first, and the balls give the last push.
        ...([["Heel", "low"], ["ToePads", "takeoff"]] as const).map(([part, to]) => ({ a: onPart("ground", "top"), b: onPart("a", `${side}${part}`), hold: keptFrom(STAGE_START), from: "begin", to, sets: null })),
        ...["Heel", "ToePads"].map((part) => ({ a: facing(held(onPart("a", `${side}${part}`), STAGE_START)), b: onPart("a", `${side}${part}`), from: "touchdown", to: null, sets: null })),
      ]),
    }),
    promised("it rises to its height", here(), at("hop/apex"), { type: "distance", from: held(mass, at("hop/takeoff")), to: mass, along: UP }, { least: apex - 0.04, most: apex + 0.04 }),
    ...SIDES.map((side) => promised(`the ${side} foot is in the air`, here(), at("hop/apex"), above(`${side}ToePads`), { least: 0.02 })),
  ];
}
export namespace hopping {
  /** One hop on the spot. */
  export interface IHop {
    /** Seconds of standing from the begin of the staging, and then of the crouch. */
    readonly crouches: readonly [still: number, sinks: number];

    /** How far the hips sink. */
    readonly sinks: sized.ILength;

    /** Seconds of the push. */
    readonly pushes: number;

    /** Metres by which the body rises after it has left the ground. */
    readonly apex: number;

    /** Seconds from the touch of the feet to a stand. */
    readonly settles: number;

    /** Whole turns in the air to the left, negative to the right. Absent, none. */
    readonly turns?: number;
  }

  /** Seconds in the air, up to this height and down again. */
  export function airtime(apex: number): number {
    return 2 * Math.sqrt((2 * apex) / 9.81);
  }
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const UP = { x: 0, y: 1, z: 0 };
