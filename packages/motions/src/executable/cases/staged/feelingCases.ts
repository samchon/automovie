import type { AutoMovieHumanSide, IAutoMovieStagingGroup } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { FACES } from "./FACES";
import { FINGERS } from "./FINGERS";
import type { IStagedCase } from "./IStagedCase";
import type { fingerBends } from "./fingerBends";
import type { handAt } from "./handAt";
import { handCase } from "./handCase";
import { joinedPalms } from "./joinedPalms";
import { onSides } from "./onSides";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { standingCase } from "./standingCase";
import { swung } from "./swung";

/**
 * Open palms, a back that rounds or opens, hands joined in greeting or prayer, and a plea.
 *
 * All places, degrees and seconds are chosen.
 *
 * @todo Shoulders that rise, drop or draw back wait for a joint of the girdle.
 */
export function feelingCases(): readonly IStagedCase[] {
  return [...palms(), ...bearings(), ...prayers(), plea()];
}

function palms(): readonly IStagedCase[] {
  const open = { fingers: { x: 0.2, y: 0.15, z: 1 }, palm: { x: -0.1, y: 1, z: 0 } };
  return [
    handCase("gesture-palms-up", { strokes: [{ arrives: 0.4, lasts: 0.6, hands: onSides({ fingers: FINGERS.eased, at: { out: 0.18, up: -0.01, ahead: 0.3, ...open } }) }] }),
    // One hand is offered low and far out, as to a dog.
    handCase("gesture-palms-up-low", { strokes: [{ arrives: 0.4, lasts: 0.6, hands: { right: { fingers: FINGERS.eased, at: { out: 0.29, up: -0.26, ahead: 0.3, ...open } } } }] }),
  ];
}

/** A slump and its opposite. Without a way back the attitude stays to the end. */
function bearings(): readonly IStagedCase[] {
  const slumped = (chest: number, head: number): playRows.IShown => ({ "chest.flexion": chest, "head.flexion": head });
  const bowed = (key: string) => promised("the head is lower", here(), at(`slumps/${key}`), { type: "distance", from: held(onPart("a", "head"), STAGE_START), to: onPart("a", "head"), along: UP }, { most: -0.005 });
  const opened = (id: string, times: readonly [number, number, number | null], more: playRows.IShown): IAutoMovieStagingGroup => {
    const [arrives, lasts, back] = times;
    const open: playRows.IShown = { "chest.flexion": -8, "head.flexion": -4, ...more };
    return playRows(id, 0.3, [[0, still(open)], [arrives, open], [lasts, open], ...(back === null ? [] : [[back, still(open)] as const])]);
  };
  const fists = Object.fromEntries(SIDES.flatMap((side) => ["Index", "Middle", "Ring", "Little"].flatMap((digit) => [
    [`${side}${digit}Proximal.flexion`, 85], [`${side}${digit}Intermediate.flexion`, 95], [`${side}${digit}Distal.flexion`, 60],
  ])));
  return [
    // The arms hang down from their shoulders however far the back rounds.
    standingCase("gesture-slump", 3.3, () => {
      const down = { ...slumped(18, 14), ...FACES.defeated };
      return [playRows("slumps", 0.3, [[0, still(down)], [0.7, down], [1.2, down], [0.8, still(down)]]), ...SIDES.map((side) => hangs(side, 0.7, 1.2)), bowed("key1")];
    }),
    // Without a wish of their own the arms ride along with the back.
    standingCase("gesture-slump-kept", 3.3, () => {
      const down = slumped(18, 14);
      return [playRows("slumps", 0.3, [[0, still(down)], [0.7, down], [1.2, down], [0.8, still(down)]]), bowed("key1")];
    }),
    // The back gives way first, and then the head falls. The face stays to the end.
    standingCase("gesture-defeated-slump", 4, () => [
      playRows("slumps", 0.3, [[0, { ...slumped(0, 0), ...still(FACES.defeated) }], [0.8, slumped(13, 0)], [0.9, { ...slumped(28, 24), ...FACES.defeated }], [2, { ...slumped(28, 24), ...FACES.defeated }]]),
      ...SIDES.map((side) => hangs(side, 1.7, 2)), bowed("key2"),
    ]),
    // The hands close at the sides.
    standingCase("gesture-square-shoulders", 2.8, () => [
      opened("squares", [0.45, 1.2, 0.6], { ...FACES.determined, ...fists }),
      ...SIDES.map((side) => promised(`the ${side} hand is closed`, here(), at("squares/key1"), { type: "distance", from: onPart("a", `${side}MiddleTip`), to: onPart("a", `${side}Palm`) }, { most: 0.05 })),
    ]),
    standingCase("gesture-square-shoulders-open", 1.55, () => [opened("squares", [0.45, 0.8, null], {})]),
  ];
}

/** The fingers of an arm at ease point to the ground. */
function hangs(side: AutoMovieHumanSide, arrives: number, lasts: number): IAutoMovieStagingGroup {
  return AutoMovieMotionReach.look({
    id: `${side} hangs`, location: here(), from: at(STAGE_START.id, 0.3), frame: onPart("a", `${side}Palm`), axis: AHEAD, toward: worldAt({ x: 0, y: -1000, z: 0 }), within: 15, arrives, lasts,
  });
}

/** The palms lie on each other before the breast, the nose or the brow, under the chin or over the head. */
function prayers(): readonly IStagedCase[] {
  const breast = { up: 0.03, ahead: 0.21 };
  const prayed = (name: string, where: Pick<handAt.IPlace, "from" | "up" | "ahead">, wears: playRows.IShown = {}, fingers: fingerBends.IFingers = FINGERS.flat, lasts: number = 1.4): IStagedCase =>
    handCase(`gesture-prayer-${name}`, { strokes: [{ arrives: 0.6, lasts, ...joinedPalms(fingers, { ...UPRIGHT, ...where, out: 0 }) }], ...(Object.keys(wears).length === 0 ? {} : { wears }) });
  const bows = (spine: number, head: number): playRows.IShown => ({ "spine.flexion": spine, "head.flexion": head });
  return [
    prayed("namaste", breast, { ...bows(8, 6), ...FACES.smile }), prayed("gassho", breast, bows(14, 4)), prayed("thaiWaiPeer", breast, { ...bows(3, 8), ...FACES.smile }),
    // The higher the other one stands, the higher the hands and the lower the bow. The thumbs are at the nose and between the brows.
    prayed("thaiWaiElder", { from: "head", up: 0, ahead: 0.18 }, bows(10, 14)), prayed("thaiWaiReverent", { from: "head", up: 0.05, ahead: 0.17 }, bows(20, 20)),
    prayed("claspedPrayer", { up: 0.05, ahead: 0.25 }, { "head.flexion": 18, ...FACES.serene }, FINGERS.clasped),
    prayed("chin", { from: "head", up: -0.1, ahead: 0.17 }, {}, FINGERS.flat, 0.8), prayed("claspedChin", { from: "head", up: -0.11, ahead: 0.18 }, {}, FINGERS.clasped, 0.8),
    prayed("overhead", { from: "head", up: 0.41, ahead: 0 }, {}, FINGERS.flat, 0.8),
  ];
}

/** Clasped hands shake before the chin, and the trunk sways forward with each shake. */
function plea(): IStagedCase {
  const [count, cycle] = [3, 0.45];
  const hands = (up: number, ahead: number) => joinedPalms(FINGERS.clasped, { ...UPRIGHT, out: 0, up, ahead });
  return handCase("gesture-plead-beg", {
    strokes: swung(hands(0.15, 0.33), hands(0.09, 0.34), { arrives: 0.4, count, cycle, rests: 0.4 }),
    wears: { "spine.flexion": 6, "head.flexion": -6, ...FACES.imploring },
    also: [playRows("sways", 0.7, [[0, { "chest.flexion": 0 }], ...Array.from({ length: 2 * count }, (_, index): playRows.IRow => [cycle / 2, { "chest.flexion": index % 2 === 0 ? 3 : 0 }])])],
  });
}

function still(shown: playRows.IShown): playRows.IShown {
  return Object.fromEntries(Object.keys(shown).map((key) => [key, 0]));
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const UP = { x: 0, y: 1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };

/** The fingers up and the palm to the other one. */
const UPRIGHT = { fingers: { x: 0, y: 1, z: 0.25 }, palm: { x: -1, y: 0, z: 0 } } as const;
