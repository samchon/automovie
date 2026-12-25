import type { AutoMovieBodySide, IAutoMovieStagingGroup } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import type { AutoMovieMotionSign } from "../../../templates/expression/expressive/AutoMovieMotionSign";
import { SIGNS } from "../../../internal/sign/SIGNS";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import type { handAt } from "./handAt";
import { handCase } from "./handCase";
import { hopping } from "./hopping";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import type { playRows } from "./playRows";
import { promised } from "./promised";
import { seated } from "./seated";
import { signCase } from "./signCase";

/**
 * Palms that clap or rub each other, fists that pump, and a cheer that dips or hops.
 *
 * All places, degrees and seconds are chosen.
 */
export function applauseCases(): readonly IStagedCase[] {
  return [...claps(), ...cheers(), ...pumps(), ...rubs()];
}

/** Applause of several kinds. */
function claps(): readonly IStagedCase[] {
  return [
    signCase("gesture-clap-polite", "clap"), signCase("gesture-clap-enthusiastic", "clapWarmly", { side: "left" }), signCase("gesture-clap-single", "clapOnce"),
    signCase("gesture-clap-overhead", "clapOverhead"), signCase("gesture-clap-slow", "clapSlowly"),
  ];
}

/** Both fists are over the head at each pump and lower between, over a dip or a hop. */
function cheers(): readonly IStagedCase[] {
  const fists = (place: handAt.IPlace): handCase.IStroke["hands"] => onSides({ fingers: FINGERS.fist, at: place });
  const up = fists({ ...limbs.reach(0.414, 0.879, 0.121), fingers: AXES.up, palm: { x: -0.5, y: 0, z: 1 } });
  const down = fists({ ...limbs.reach(0.466, 0.517, 0.207), fingers: AXES.up, palm: { x: -0.5, y: 0, z: 1 } });
  const wears: playRows.IShown = { ...FACES.grin, "chest.flexion": -6, "head.flexion": -8 };
  const over = (moment: string) => SIDES.map((side) => promised(`the ${side} fist is over the head`, here(), at(`gesture/${moment}`), { type: "distance", from: onPart("a", "head"), to: onPart("a", `${side}Palm`), along: AXES.up }, { least: limbs.arm(0.259) }));
  const flies: number = hopping.airtime(0.08);
  return [
    signCase("gesture-cheer-bouncing", "cheer", { also: [dips([[0.7, 0], [0.19, 0.05], [0.19, 0], [0.19, 0.05], [0.19, 0]]), ...over("shown")] }),
    seated(signCase("gesture-cheer-seated", "cheer", { also: over("shown") })),
    // The first drop is the crouch that it hops from, and the fists stay up through the hop.
    handCase("gesture-cheer-hopping", {
      wears, stands: () => hopping({ still: 0.8, sinks: 0.25, dips: 0.1, pushes: 0.2, apex: 0.08 }), also: over("stroke0"),
      strokes: [
        { arrives: 0.5, hands: up }, { arrives: 0.25, hands: down }, { arrives: 0.2, lasts: flies + 0.35, hands: up }, { arrives: 0.25, hands: down }, { arrives: 0.2, lasts: 0.5, hands: up },
      ],
    }),
  ];
}

/** The hips sink by so many metres over the planted feet, at seconds counted from one to the next. */
function dips(rows: readonly [readonly [seconds: number, metres: number], ...(readonly [seconds: number, metres: number])[]]): IAutoMovieStagingGroup {
  const [first, ...others] = rows.map(([arrives, metres]) => ({
    end: onPart("a"), target: shifted(held(onPart("a"), STAGE_START), { y: -metres }), hold: { x: OPEN, z: OPEN }, arrives, stance: UNSTATED,
  }));
  return AutoMovieMotionReach.through({ id: "dips", location: here(), from: STAGE_START, targets: [first!, ...others] });
}

/** A raised fist is pulled down in triumph and driven up again. */
function pumps(): readonly IStagedCase[] {
  return [signCase("gesture-fist-pump", "pumpFist"), signCase("gesture-fist-pump-overhead", "pumpFistHigh", { side: "left" })];
}

/** The palms stay on each other while one slides along the other one. */
function rubs(): readonly IStagedCase[] {
  const { near, far, ...rub } = SIGNS.rubHands;
  const rubbed = (name: string, side: AutoMovieBodySide, place: Partial<AutoMovieMotionSign.ISign.IPlace>, count: number, cycle: number, face: playRows.IShown): IStagedCase => {
    const at_ = (pose: AutoMovieMotionSign.ISign.IPose): AutoMovieMotionSign.ISign.IPose => ({ ...pose, other: { ...pose.other, at: { ...near.other!.at!, ...place } } });
    return signCase(`gesture-rub-hands-${name}`, { ...rub, near: at_(near), far: at_(far), times: { ...rub.times, count, cycle }, face }, {
      side, also: [promised("the palms stay together", here(), during(at("gesture/shown"), at("gesture/leaves")), { type: "distance", from: onPart("a", "leftPalm"), to: onPart("a", "rightPalm"), along: AXES.up }, { least: limbs.arm(-0.034), most: limbs.arm(0.034) })],
    });
  };
  return [
    rubbed("low", "left", { up: -0.28 }, 4, 0.45, FACES.grin), rubbed("anticipation", "left", {}, 4, 0.45, FACES.grin),
    // Before the mouth, which blows on them.
    rubbed("warmth", "right", { from: "head", up: -0.17, ahead: 0.36, fingers: { x: -0.25, y: 1, z: 0.4 } }, 6, 0.33, FACES.blowing),
    rubbed("scheming", "right", { up: 0.12, ahead: 0.31, fingers: { x: -0.25, y: 1, z: 0.7 } }, 3, 0.9, FACES.sly),
  ];
}
