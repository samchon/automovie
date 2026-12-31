import type { IAutoMovieStagingGroup } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { AutoMovieMotionKneel } from "../../../templates/locomotion/floor/AutoMovieMotionKneel";
import type { kneelWays } from "../../../internal/whole-body/kneelWays";
import { FACES } from "../../../internal/expression/FACES";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { legSeen } from "./legSeen";
import { playRows } from "./playRows";
import { still } from "../../../internal/expression/still";

/** Crouches, and kneels on one knee or on both. All shares, degrees and seconds are chosen. */
export function kneelCases(): readonly IStagedCase[] {
  return [
    crouch("crouch-partial", { low: "half", braced: true, seconds: { lowers: 0.5, holds: 0.4, rises: 0.5 } }, [65, 85]),
    crouch("crouch-full", { low: "deep", braced: true, seconds: { lowers: 0.7, holds: 0.5, rises: 0.7 } }, DEEP),
    crouch("transition-squat-sit", { low: "seat", braced: false, seconds: { lowers: 0.6, holds: 3, rises: 0.6 } }, [108, 132]),
    kneelCases.start("one"), kneelCases.start("both"), kneelCases.start("sitBack"),
    kneel("ritual-genuflect", { side: "right", on: "one", seconds: { step: 0.4, lower: 0.45, settle: 0.5, hold: 0 }, rises: true }),
    kneel("transition-kneel-briefly", { side: "right", on: "one", seconds: { step: 0.4, lower: 0.45, settle: 0.5, hold: 1 }, rises: true }),
    // Beaten: the head bows as the second knee comes down.
    kneel("gesture-drop-to-knees", { side: "right", on: "both", leans: 18, braced: false, seconds: DROPS }, BEATEN),
    kneel("gesture-drop-to-knees-braced", { side: "left", on: "both", leans: 20, seconds: DROPS }, BEATEN),
    // Down on one knee to tie a lace, to propose or to rest, and down on both and back over the heels. Nobody stands up again.
    kneel("standing-take-a-knee-right", { side: "right", on: "one", seconds: RESTS }), kneel("standing-take-a-knee-left", { side: "left", on: "one", seconds: RESTS }),
    kneel("standing-kneel-sit", { side: "right", on: "heels", leans: 5, seconds: RESTS }),
  ];
}

export namespace kneelCases {
  /** The one stance that a continuation starts from. */
  export function start(way: "one" | "both" | "sitBack", build = AutoMovieMotionKneel.kneel): IStagedCase {
    switch (way) {
      case "one": return kneel("kneel-one", { side: "right", on: "one", seconds: { step: 0.4, lower: 0.5, settle: 0.5, hold: 0.6 } }, undefined, build);
      case "both": return kneel("kneel-both", { side: "right", on: "both", leans: 15, seconds: { step: 0.4, lower: 0.5, settle: 0.5, hold: 0.6 } }, undefined, build);
      case "sitBack": return kneel("kneel-sitBack", { side: "right", on: "heels", leans: 10, seconds: { step: 0.4, lower: 0.5, settle: 0.6, hold: 0.6 } }, undefined, build);
    }
  }
}

/** @param knee Degrees of both knees at the lowest. */
function crouch(name: string, way: kneelWays.ICrouch, knee: readonly [number, number]): IStagedCase {
  const act: IAutoMovieStagingGroup = AutoMovieMotionKneel.crouch({ ...way, ...WHO, location: here() });
  return companyCase(name, {
    seconds: secondsOf(act)("end") + 0.3, persons: [{ id: "a", moves: true }],
    does: () => [act, ...SIDES.map((side) => legSeen.bent(side, "set/lowest", ...knee))],
  });
}

/** A kneel that says only what sets it apart from staying down upright with the hands on the thighs. */
interface IKnelt extends Pick<kneelWays.IKneel, "side" | "on">, Partial<Pick<kneelWays.IKneel, "leans" | "braced" | "rises">> {
  readonly seconds: Readonly<Record<"step" | "lower" | "settle" | "hold", number>>;
}

/** @param wears What comes as the body settles, and stays. */
function kneel(name: string, way: IKnelt, wears?: playRows.IShown, build = AutoMovieMotionKneel.kneel): IStagedCase {
  const act: IAutoMovieStagingGroup = build({
    leans: 0, form: AutoMovieMotionKneel.FORM, braced: true, rises: false, ...way, seconds: { ...AutoMovieMotionKneel.SHIFTS, ...way.seconds }, ...WHO, location: here(),
  });
  const second = secondsOf(act);
  return companyCase(name, {
    seconds: second("end") + 0.3, persons: [{ id: "a", moves: true }],
    does: () => [
      act,
      // The other foot stands before its knee.
      legSeen.levelThigh(otherOf(way.side), "set/down", 15), ...(way.on === "heels" ? SIDES.map((leg) => legSeen.bent(leg, "set/settled", ...DEEP)) : []),
      ...(wears === undefined ? [] : [playRows("wears", second("down"), [[0, still(wears)], [second("settled") - second("down"), wears], [way.seconds.hold, wears]])]),
    ],
  });
}

/** The person `a` who has stood since the begin: the act `set`. */
const WHO = { id: "set", from: STAGE_START, body: "a", ground: GROUND_TOP, still: 0.3 } as const;

/** Degrees of a knee that is folded as far as it goes. A deep squat needs 140, and this joint ends at 139.8. */
const DEEP = [139, 140] as const;
const DROPS = { step: 0.3, lower: 0.35, settle: 0.4, hold: 1.2 } as const;
const RESTS = { step: 0.5, lower: 0.5, settle: 0.5, hold: 2 } as const;
const BEATEN: playRows.IShown = { "head.flexion": 25, ...FACES.defeated };
