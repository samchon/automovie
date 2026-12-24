import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { gripOf } from "./gripOf";
import { inHand } from "./inHand";
import { outAt } from "./outAt";
import { propAct } from "./propAct";
import { softThing } from "./softThing";
import { stick } from "./stick";
import { upright } from "./upright";
import { workBench } from "./workBench";

/**
 * Hands that move cloth and cord: a towel is folded, a sheet is snapped, a flag is waved, a rope is drawn and a lace is crossed.
 *
 * A hand leads the points that it holds, and the rest of the matter goes by its weight. All
 * metres and seconds are chosen.
 */
export function textileCases(): readonly IStagedCase[] {
  return [foldsTowel(), snapsSheet(), wavesFlag(), drawsRope(), crossesLace()];
}

const { TOP } = workBench;
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);

/** Metres to the left, up from the bench and ahead, and the seconds since the place before. */
type IStop = readonly [x: number, up: number, z: number, when: number];

/** Seconds until the pads are at the matter, and until they have closed on it. */
const [REACHES, CLOSES] = [0.8, 0.15] as const;

/**
 * The pads of a hand come from above to a site of soft matter, take it along over places and let go: the act `id`, whose
 * `arrival1` is the moment from which they hold it, and `arrival2` and so on for the places.
 *
 * @param until When they let go. `null`, they hold it to the end.
 * @param fingers Where the fingers point, square to up.
 */
function takesAlong(id: string, side: AutoMovieHumanSide, site: IAutoMovieFrameReference, from: IAutoMovieInstantReference, stops: readonly IStop[], until: IAutoMovieInstantReference | null, fingers: IAutoMovieVector3 = AXES.ahead): readonly IAutoMovieStagingStatement[] {
  const { a: pads, b: there } = gripOf({ side, on: site, fingers });
  return [
    propAct.leads(id, from, pads, [[there, REACHES], [there, CLOSES], ...stops.map(([x, up, z, when]): propAct.IStop => [gripOf({ side, on: worldAt({ x, y: TOP + up, z }), fingers }).b, when])], propAct.within(25)),
    propAct.joins(`${id} holds`, at(`${id}/arrival1`), { a: site, b: pads, hold: propAct.ANYHOW }, until), propAct.shapes(`${id} pinches`, from, side, FINGERS.pinched, REACHES, until),
  ];
}

const own = (side: AutoMovieHumanSide): 1 | -1 => (side === "left" ? 1 : -1);
/** Ahead and to the middle, so that one hand leaves room for the other one. */
const inward = (side: AutoMovieHumanSide): IAutoMovieVector3 => ({ x: -own(side) * Math.SQRT1_2, y: 0, z: Math.SQRT1_2 });
const cornerOf = (thing: string, row: "near" | "far", side: AutoMovieHumanSide): IAutoMovieFrameReference => onPart(thing, `${row}${side === "left" ? "Left" : "Right"}`);

/** Metres across and ahead of a cloth on the bench, and from the person to its middle. */
const CLOTH = { width: 0.4, length: 0.36, middle: 0.5 } as const;
const FAR: number = CLOTH.middle + CLOTH.length / 2;
const clothOn = (id: string, density: number) => softThing.cloth({ id, width: CLOTH.width, length: CLOTH.length, density, at: { x: 0, y: TOP + 0.002, z: CLOTH.middle } });

/** Both hands carry the near corners over the half that lies to the far ones, lay them there and let go. */
function foldsTowel(): IStagedCase {
  const [top, gap] = [onPart("table", "top"), 0.012];
  const laid: IAutoMovieInstantReference = at("left folds/arrival3", 0.2);
  return companyCase("textile-fold-towel", {
    seconds: 0.3 + REACHES + CLOSES + 1.4 + 0.2 + 0.7 + 0.3, boxes: [workBench(), clothOn("towel", 0.45)],
    does: () => SIDES.flatMap((side) => [
      ...takesAlong(`${side} folds`, side, cornerOf("towel", "near", side), BEGIN, [[own(side) * 0.2, 0.2, CLOTH.middle, 0.7], [own(side) * 0.2, gap, FAR - 0.01, 0.7]], laid), propAct.home(laid, side, 0.7),
      seen.past(cornerOf("towel", "near", side), top, seen.UP, `${side} folds/arrival2`, { least: 0.18 }),
      seen.apart(cornerOf("towel", "near", side), cornerOf("towel", "far", side), [`${side} folds/arrival3`, `${side} hand goes home/end`], { most: 0.04 }),
    ]),
  });
}

/** Both hands lift a sheet until it hangs, snap it down and catch it, twice. */
function snapsSheet(): IStagedCase {
  const [high, low] = [0.52, 0.4];
  const ways = [[high, 0.8], [low, 0.15], [low, 0.25], [high, 0.4], [low, 0.15], [low, 0.4]] as const;
  return companyCase("textile-shake-sheet", {
    seconds: 0.3 + REACHES + CLOSES + ways.reduce((sum, [, when]) => sum + when, 0), boxes: [workBench(), clothOn("sheet", 0.14)],
    does: () => SIDES.flatMap((side) => {
      const [taken, hangs, id] = [cornerOf("sheet", "near", side), cornerOf("sheet", "far", side), `${side} snaps`] as const;
      return [
        ...takesAlong(id, side, taken, BEGIN, ways.map(([up, when]): IStop => [own(side) * 0.2, up, 0.4, when]), null), seen.past(taken, hangs, seen.UP, `${id}/arrival2`, { least: 0.25 }),
        ...[2, 5].map((up) => seen.moved(taken, `${id}/arrival${up}`, `${id}/arrival${up + 1}`, { least: high - low - 0.01 }, AXES.down)),
        ...[3, 6].map((down) => seen.moved(taken, `${id}/arrival${down}`, `${id}/arrival${down + 1}`, { most: 0.01 })),
      ];
    }),
  });
}

/** One hand holds a staff in its middle and leads it from side to side, and then stands it up again. */
function wavesFlag(): IStagedCase {
  const [radius, length, hoist] = [0.0125, 1.2, 0.35];
  const [staff, chest] = [onPart("flag"), held(onPart("a", "chest"), STAGE_START)];
  const [bottom, top, fast] = [onPart("flag", "bottom"), onPart("flag", "top"), onPart("flag", "top hoist")];
  const leaning = (degrees: number): IAutoMovieFrameReference => {
    const angle: number = (degrees * Math.PI) / 180;
    return outAt({ x: -0.15 + 0.15 * Math.sin(angle), y: 0, z: 0.42 }, { x: Math.sin(angle), y: Math.cos(angle), z: 0 }, AXES.ahead, chest);
  };
  const [left, right] = [leaning(30), leaning(-30)];
  return companyCase("textile-wave-flag", {
    seconds: 0.3 + 0.9 + 3 * 1.6 + 0.7 + 0.4,
    boxes: [softThing.sewn(stick.loose(stick({ id: "flag", radius, length, mass: 0.35 })), { x: radius, y: length / 2 - hoist, z: 0 }, { id: "panel", width: hoist, length: 0.5, density: 0.11 })],
    does: () => [
      inHand.holds("flag", barGrip.join("right", { on: upright(staff), radius, hold: "firm" })), propAct.shapes("right grips", STAGE_START, "right", FINGERS.gripped, 0.3, null),
      propAct.leads("raises", BEGIN, staff, [[left, 0.9]], propAct.within(8)), propAct.rounds({ id: "waves", from: at("raises/arrival0"), end: staff, places: [[right, 0.5], [left, 1]], count: 3, seconds: 1.6, hold: propAct.within(8) }),
      propAct.leads("stands", at("waves/end"), staff, [[leaning(0), 0.7]], propAct.within(5)),
      seen.leans(bottom, top, seen.UP, "raises/arrival0", { least: 20, most: 40 }), seen.leans(bottom, top, seen.UP, "stands/end", { most: 6 }),
      seen.apart(fast, top, ["raises/arrival0", "stands/end"], { most: radius + 0.005 }), seen.apart(onPart("flag", "top fly"), fast, ["raises/arrival0", "stands/end"], { least: 0.05 }),
    ],
  });
}

/** Two hands take a rope at two places and draw it back. The box at its other end follows over the bench. */
function drawsRope(): IStagedCase {
  const [up, way, near, far] = [0.012, 0.16, 0.38, 0.56];
  const [box, half] = [onPart("box"), 0.04];
  const place = (z: number): readonly IStop[] => [[0, 0.05, z, 0.3], [0, 0.05, z - way, 0.9], [0, 0.05, z - way, 0.3]];
  const until: IAutoMovieInstantReference = at("right draws/arrival4", 0.1);
  return companyCase("textile-pull-rope", {
    seconds: 0.3 + REACHES + CLOSES + 1.5 + 0.5,
    boxes: [
      workBench(), placeBox({ id: "box", half: { x: half, y: 0.03, z: half }, mass: 1.5, at: { x: 0, y: TOP + 0.03, z: 0.7 + half } }),
      softThing.cord({ id: "rope", radius: 0.008, density: 0.05, from: { x: 0, y: TOP + up, z: 0.3 }, to: { x: 0, y: TOP + up, z: 0.7 }, sites: { near: 0.2, far: 0.65, end: 1 } }),
    ],
    does: () => [
      AutoMovieMotionContact.hold({ id: "rope is tied", location: here(), from: STAGE_START, a: shifted(box, { y: up - 0.03, z: -half }), b: onPart("rope", "end"), hold: propAct.ANYHOW, lasts: null, stance: UNSTATED }),
      ...takesAlong("right draws", "right", onPart("rope", "near"), BEGIN, place(near), until, inward("right")), ...takesAlong("left draws", "left", onPart("rope", "far"), BEGIN, place(far), until, inward("left")),
      seen.moved(box, "right draws/arrival2", "right draws/arrival3", { least: way - 0.06 }, AXES.back), seen.apart(onPart("rope", "near"), onPart("rope", "far"), ["right draws/arrival2", "right draws/arrival4"], { least: 0.15, most: 0.19 }),
    ],
  });
}

/**
 * A lace is fixed in its middle. Its ends are laid across each other, each hand takes the other end, one end goes below the
 * raised other one, and the lace is drawn shut at the crossing.
 */
function crossesLace(): IStagedCase {
  const [middle, half, reach] = [0.5, 0.012, 0.2];
  const [one, other] = [onPart("shoe", "leftEnd"), onPart("shoe", "rightEnd")];
  const [first, second] = [onPart("shoe", "leftNear"), onPart("shoe", "rightNear")];
  const [laid, done] = [at("left crosses/arrival3", 0.1), at("left threads/arrival4")];
  return companyCase("textile-tie-lace", {
    seconds: 0.3 + 2 * (REACHES + CLOSES) + 1 + 0.1 + 1.2 + 0.9 + 0.7 + 0.2,
    boxes: [workBench(), softThing.tied(
      placeBox({ id: "shoe", half: { x: 0.01, y: half, z: 0.03 }, mass: null, at: { x: 0, y: TOP + half, z: middle } }),
      { id: "lace", radius: 0.002, density: 0.004, from: { x: -reach, y: half + 0.002, z: 0 }, to: { x: reach, y: half + 0.002, z: 0 }, sites: { rightEnd: 0, rightNear: 0.4, leftNear: 0.6, leftEnd: 1 } }, 0.5,
    )],
    does: () => [
      // The left end goes nearer to the person and the right one beyond it.
      ...takesAlong("left crosses", "left", one, BEGIN, [[0.05, 0.08, 0.42, 0.5], [-0.05, 0.02, 0.44, 0.5]], laid, inward("left")), ...takesAlong("right crosses", "right", other, BEGIN, [[-0.05, 0.12, 0.58, 0.5], [0.05, 0.04, 0.56, 0.5]], laid, inward("right")),
      seen.past(one, other, AXES.right, "left crosses/arrival3", { least: 0.08 }),
      // Each hand now takes the end on its own side.
      ...takesAlong("right lifts", "right", one, laid, [[-0.02, 0.14, 0.43, 0.4], [-0.02, 0.14, 0.43, 0.8], [-0.02, 0.14, 0.43, 0.9]], done, inward("right")),
      ...takesAlong("left threads", "left", other, laid, [[0.06, 0.03, 0.46, 0.4], [-0.06, 0.03, 0.46, 0.8], [-0.06, 0.03, 0.46, 0.9]], done, AXES.right),
      seen.past(one, other, seen.UP, ["left threads/arrival2", "left threads/arrival3"], { least: 0.09 }), seen.moved(other, "left threads/arrival2", "left threads/arrival3", { least: 0.11 }, AXES.right),
      { type: "relation", id: "shuts", location: here(), during: during(at("left threads/arrival3", 0.1), null), meet: "frames", a: first, b: second, hold: propAct.ANYHOW, closes: 0.5 },
      ...SIDES.map((side) => propAct.home(done, side, 0.7)), seen.apart(first, second, ["left hand goes home/begin", "left hand goes home/end"], { most: 0.005 }),
    ],
  });
}
