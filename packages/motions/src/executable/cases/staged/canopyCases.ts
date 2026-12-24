import type { AutoMovieHumanSide, IAutoMovieStagingBody, IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { beat } from "../../../internal/whole-body/beat";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionForce } from "../../../primitives/outside/AutoMovieMotionForce";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { setCase } from "./setCase";
import { softThing } from "./softThing";

/**
 * A fall under an open canopy: a sheet that the air holds back, eight lines from its rim to the
 * shoulders, and a landing on both feet.
 *
 * All sizes, matter and seconds are chosen. The speed is the one at which the air bears a person
 * of 75 kg under a sheet of this size.
 */
export function canopyCases(): readonly IStagedCase[] {
  return [lands()];
}

/** The hips go down evenly, the knees take the speed at the ground, and the sheet comes down after. */
function lands(): IStagedCase {
  const [from, to] = [STAGE_START, at("goes/land")];
  return companyCase("canopy-landing", {
    seconds: FALLS + GIVES + RISES + 0.5, persons: [], things: (person) => [falls(person)], boxes: [canopy(), ...LINES.map(line)],
    does: () => [
      AutoMovieMotionPassage.course({
        id: "goes", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "stood", to: null }],
        beats: [
          beat("nears", FALLS - 0.4), beat("land", 0.4, { root: below(setCase.hipsAt({})), sets: "begin" }),
          beat("absorbed", GIVES, { root: below(setCase.hipsAt(limbs.legs({ y: -0.42, z: -0.25 }))), named: [below(setCase.chestAt(limbs.legs({ z: 0.03 })))] }),
          beat("stood", RISES, { root: below(setCase.hipsAt({})) }),
        ],
        contacts: SIDES.map((side) => ({ a: shifted(onPart("ground", "top"), { x: limbs.stance(side === "left" ? 0.5 : -0.5) }), b: onPart("a", `${side}Sole`), from: "land", to: null, sets: "nears" })),
      }),
      AutoMovieMotionForce.immerse({
        id: "air bears", location: here(), from: STAGE_START, lasts: null,
        fluid: { on: { bodies: ["canopy"] }, surface: { type: "world" }, bounded: false, density: 1.2, viscosity: 1.8e-5, flow: { x: 0, y: 0, z: 0 } },
      }),
      ...LINES.flatMap(({ id, rim, side }) => [made(`${id} is sewn on`, onPart(id, "top"), onPart("canopy", rim)), made(`${id} bears`, onPart(id, "low"), onPart("a", `${side}ShoulderTop`))]),
      ...SIDES.flatMap((side) => [
        ...propAct.steadies(`${side} hand goes to a line`, side, STAGE_START, { a: onPart(`${side}0`, "held"), b: onPart("a", `${side}Palm`), hold: propAct.ANYHOW }, 0.7, at("goes/land")),
        propAct.shapes(`${side} closes`, at(STAGE_START.id, 0.6), side, FINGERS.gripped, 0.2, at("goes/land")),
      ]),
      promised("the canopy stays over the head", here(), { type: "interval", from, to }, { type: "distance", from: onPart("a", "crown"), to: onPart("canopy", "middle"), along: AXES.up }, { least: ABOVE - 1.5 }),
      promised("the body goes down evenly", here(), { type: "between", from, to, share: 0.5 }, { type: "distance", from: held(onPart("a"), STAGE_START), to: onPart("a"), along: AXES.down }, { least: HIGH / 2 - 0.2, most: HIGH / 2 + 0.2 }),
      promised("it ends standing", here(), at("goes/stood"), { type: "distance", from: held(onPart("a"), STAGE_START), to: onPart("a"), along: AXES.down }, { least: HIGH - 0.04, most: HIGH + 0.04 }),
    ],
  });
}

const SIDES: readonly [AutoMovieHumanSide, AutoMovieHumanSide] = ["left", "right"];

/** Metres per second of the fall, seconds of it, of the giving knees and of standing up, and metres of the way down. */
const [SPEED, FALLS, GIVES, RISES] = [4, 2, 0.25, 0.9] as const;
const HIGH: number = SPEED * FALLS;

/** Metres along each side of the sheet, of the ball that it lies round, and from the shoulders to its middle. */
const [WIDE, ROUND, ABOVE] = [9, 5, 8] as const;

/** A shoulder in the axes of the hips, metres. The lines come to the real one at once. */
const SHOULDER = { x: 0.17, y: 0.5 } as const;

/** Eighths of the sheet at which the lines hold it on the left, two along each side of its rim. The right ones mirror them. */
const HOLDS = [[8, 6], [8, 2], [6, 8], [6, 0]] as const;
const LINES = SIDES.flatMap((side) => HOLDS.map(([across, along], index): ILine => ({ id: `${side}${index}`, side, rim: `${side} rim${index}`, across: side === "left" ? across : 8 - across, along })));

interface ILine {
  readonly id: string;
  readonly side: AutoMovieHumanSide;

  /** Its site on the sheet, and the eighths at which that lies. */
  readonly rim: string;
  readonly across: number;
  readonly along: number;
}

/** Somebody who falls already, so far over the ground. */
function falls(person: IStagedCase.PersonName): IPlacedModel {
  const { body, ...model } = placePerson({ id: "a", person, at: { x: 0, y: HIGH, z: 0 } });
  return { ...model, body: { ...body, ...(body.start === undefined ? {} : { start: { ...body.start, velocity: { linear: { x: 0, y: -SPEED, z: 0 } } } }) } };
}

/** The same place of the body at the ground. */
function below(placing: IAutoMovieMotionPlacing): IAutoMovieMotionPlacing {
  return { ...placing, in: shifted(placing.in, { y: -HIGH }) };
}

/** The sheet lies round a ball at the begin. Its middle keeps its distances to all points, and the cloth folds along the rim. */
function canopy(): IAutoMovieStagingBody {
  return softThing.cloth({
    id: "canopy", width: WIDE, length: WIDE, density: 0.04, bend: 3e-6, in: onPart("a"), at: { x: 0, y: SHOULDER.y + ABOVE, z: 0 }, begins: domed,
    sites: { middle: [4, 4], ...Object.fromEntries(LINES.map(({ rim, across, along }) => [rim, [across, along] as const])) },
  });
}

function domed(across: number, along: number): IAutoMovieVector3 {
  const [x, z] = [across - WIDE / 2, along - WIDE / 2];
  const way: number = Math.hypot(x, z);
  const out: number = way === 0 ? 0 : (ROUND * Math.sin(way / ROUND)) / way;
  return { x: x * out, y: ROUND * (Math.cos(way / ROUND) - 1), z: z * out };
}

/** A line that is straight at the begin. Its first twentieth is where a hand holds it. */
function line({ id, side, across, along }: ILine): IAutoMovieStagingBody {
  const { x, y, z } = domed((across * WIDE) / 8, (along * WIDE) / 8);
  return softThing.cord({
    id, in: onPart("a"), radius: 0.002, density: 0.005, bend: 1e-5, sites: { low: 0, held: 0.05, top: 1 },
    from: { x: side === "left" ? SHOULDER.x : -SHOULDER.x, y: SHOULDER.y, z: 0 }, to: { x, y: SHOULDER.y + ABOVE + y, z },
  });
}

/** An end that is fast from the first second. Neither of the two leads, so the line pulls at both. */
function made(id: string, a: ReturnType<typeof onPart>, b: ReturnType<typeof onPart>): IAutoMovieStagingGroup {
  return AutoMovieMotionContact.hold({ id, location: here(), from: STAGE_START, a, b, hold: propAct.ANYHOW, closes: 0.1, lasts: null, stance: UNSTATED });
}
