import type { AutoMovieHumanSide } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionTouch } from "../../../templates/interaction/touch/AutoMovieMotionTouch";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { digitBends } from "./digitBends";
import { goesHome } from "./goesHome";
import { handAt } from "./handAt";
import { limbs } from "./limbs";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { signCase } from "./signCase";
import { standingCase } from "./standingCase";
import { tilted } from "../../../internal/whole-body/tilted";
import { touchCase } from "./touchCase";

/**
 * A person touches the own heart, forehead, breastbone, shoulder and forearm, and blows a kiss.
 *
 * All degrees and seconds are chosen, and so is where the kiss goes.
 */
export function ownTouchCases(): readonly IStagedCase[] {
  const fingertips = ([["forehead", "forehead"], ["sternum", "sternum"], ["shoulderRight", "rightShoulderTop"]] as const).map(([name, site]) =>
    touchCase(`touch-self-fingertips-${name}`, { back: 0.4, touches: [{ arrives: 0.4, lasts: 0.4, ends: [["leftMiddlePad", site, 60]], fingers: { left: FINGERS.eased } }] }));
  return [
    ...SIDES.flatMap((side) => [
      signCase(side === "right" ? "touch-hand-on-heart" : "touch-hand-on-heart-left", "handOnHeart", { side }),
      touchCase(`touch-self-forehead-${side}-handed`, { back: 0.4, touches: [{ arrives: 0.4, lasts: 0.4, ends: [[`${side}Palm`, "forehead", 45]], fingers: { [side]: FINGERS.eased } }] }),
      blown(side),
    ]),
    ...fingertips,
    // The forearm comes before the body to be touched.
    touchCase("touch-self-forearm-presented", {
      back: 0.4, touches: [{ arrives: 0.4, lasts: 0.4, ends: [["rightPalm", "leftForearm", 45], ["leftPalm", "abdomen", 70]], fingers: { right: FINGERS.eased, left: FINGERS.eased } }],
    }),
  ];
}

/** Two fingertips on the lips, and then the open hand before the chest, its palm up. */
function blown(side: AutoMovieHumanSide): IStagedCase {
  return standingCase(side === "right" ? "touch-blown-kiss" : "touch-blown-kiss-left", BEGIN + 0.4 + 0.25 + 0.35 + 0.25 + 0.4 + 0.3, () => [
    AutoMovieMotionTouch.blownKiss({
      id: "blows", location: here(), from: at(STAGE_START.id, BEGIN), touch: { a: onPart("a", "mouth"), b: onPart("a", `${side}IndexPad`), hold: tilted(60) }, arrives: 0.4, dwell: 0.25,
      sends: { end: onPart("a", `${side}Palm`), target: handAt(side, { from: "world", out: limbs.leg(0.108), up: limbs.leg(1.613), ahead: limbs.leg(0.538), fingers: AXES.ahead, palm: AXES.up }), arrives: 0.35, hold: tilted(20), stance: UNSTATED },
      opens: { bends: digitBends("a", side, "flat"), arrives: 0.2 }, stays: 0.25, returns: goesHome({ side, arrives: 0.4 }), stance: UNSTATED,
    }),
    playRows("puckers", BEGIN, [[0, { mouthPucker: 0 }], [0.4, { mouthPucker: 0.7 }], [0.25, { mouthPucker: 0.5 }], [0.35, { mouthPucker: 0 }]]),
    promised("the kiss goes ahead", here(), at("blows/sent"), { type: "distance", from: onPart("a", "mouth"), to: onPart("a", `${side}Palm`), along: AXES.ahead }, { least: limbs.arm(0.345) }),
  ]);
}

const SIDES: readonly AutoMovieHumanSide[] = ["right", "left"];

/** Seconds of standing before the hand sets out. */
const BEGIN: number = 0.3;
