import { AutoMovieArchetypeExerciseMat, AutoMovieArchetypePlyoBox } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieStagingBound, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { runWay } from "./runWay";
import { sized } from "../../../internal/whole-body/sized";
import { tumbleWay } from "./tumbleWay";

/**
 * Cartwheels of a small and of a tall person, round-offs, handsprings, one skill out of another
 * one, and a handspring over a box after a run.
 *
 * The skills count in legs of the person, and the run and the box in metres. All places, degrees
 * and seconds are chosen.
 */
export function tumblingCases(): readonly IStagedCase[] {
  return [
    ...SIDES.flatMap((lead) => (["f-small", "m-tall"] as const).map((person) => wheels(lead, person))), ...SIDES.map((lead) => springs("roundOff", lead)), ...SIDES.map((lead) => springs("frontHandspring", lead)), vaults(), follows(),
  ];
}

const SIDES: readonly [AutoMovieHumanSide, AutoMovieHumanSide] = ["left", "right"];
const MOVES = [{ id: "a", moves: true }] as const;
const GROUND = onPart("ground", "top");

function wheels(lead: AutoMovieHumanSide, person: "f-small" | "m-tall"): IStagedCase {
  const skill: tumbleWay.ISkill = tumbleWay.cartwheel({ x: 0, z: 0, lead });
  const [other, way] = lead === "left" ? (["right", AXES.left] as const) : (["left", AXES.right] as const);
  return companyCase(`tumbling-cartwheel-${lead}-${person}`, {
    seconds: tumbleWay.lasts([skill]), persons: [{ id: "a", person, moves: true }],
    does: () => [
      tumbleWay.goes([skill]), ...inverted("tumbles/inverted"), seen.moved("hips", STAGE_START.id, "tumbles/stood", nearLegs(tumbleWay.ASIDE), way), ...looks("tumbles/stood", AXES.ahead),
      // One foot stands while the other one is still in the air.
      seen.past(`${lead}Sole`, GROUND, AXES.up, "tumbles/firstFootDown", { least: limbs.leg(0.43) }), seen.past(`${other}Sole`, GROUND, AXES.up, "tumbles/firstFootDown", { most: 0.02 }),
    ],
  });
}

function springs(kind: "roundOff" | "frontHandspring", lead: AutoMovieHumanSide): IStagedCase {
  const skill: tumbleWay.ISkill = tumbleWay.springs(kind, { x: 0, z: 0, lead });
  return companyCase(`tumbling-${kind === "roundOff" ? "round-off" : "front-handspring"}-${lead}`, {
    seconds: tumbleWay.lasts([skill]), persons: MOVES,
    does: () => [
      tumbleWay.goes([skill]), ...inverted("tumbles/inverted"), ...flies("release", "feetDown"), seen.moved("hips", STAGE_START.id, "tumbles/stood", nearLegs(tumbleWay.AHEAD), AXES.ahead), ...looks("tumbles/stood", kind === "roundOff" ? AXES.back : AXES.ahead),
    ],
  });
}

/** A round-off begins where a cartwheel has ended. */
function follows(): IStagedCase {
  const first: tumbleWay.ISkill = tumbleWay.cartwheel({ x: 0, z: 0, lead: "left" });
  const second: tumbleWay.ISkill = tumbleWay.springs("roundOff", { x: first.ends.x, z: first.ends.z, lead: "left", tag: " again" });
  return companyCase("tumbling-one-after-another", {
    seconds: tumbleWay.lasts([first, second]), persons: MOVES,
    does: () => [
      tumbleWay.goes([first, second]), ...inverted("tumbles/inverted"), ...inverted("tumbles/inverted again"), ...looks("tumbles/stood", AXES.back),
      seen.moved("hips", STAGE_START.id, "tumbles/stood", nearLegs(tumbleWay.ASIDE), AXES.left), seen.moved("hips", "tumbles/feetDown", "tumbles/stood", nearLegs(tumbleWay.AHEAD, 0.11), AXES.ahead),
    ],
  });
}

/** Five steps, both feet off the ground, both hands on the box as the body goes over, and both feet on the mat behind it. */
function vaults(): IStagedCase {
  const steps = runWay.paced([[0.7, 0.3, 0.05], [0.95, 0.24, 0.09], [1.05, 0.2, 0.11], [1.05, 0.18, 0.12]]);
  const run: runWay.IParts = runWay.parts({ steps, by: "scene" });
  const last: number = steps.at(-1)!.z;
  /** Where both feet push off, the hands bear and the feet land. */
  const [board, hands, lands] = [last + 0.75, last + 2, last + 3.75];
  const [box, high] = [0.6, 0.03] as const;
  const [begin, ...beats] = run.beats;
  /** The hips some legs ahead of what bears the body and over it. */
  const over = (name: string, seconds: number, on: IAutoMovieFrameReference, ahead: number, up: number, degrees: number, before: string): AutoMovieMotionPassage.ICourse.IBeat =>
    beat(name, seconds, { root: tumbleWay.rootAt({ x: 0, z: limbs.leg(ahead) }, limbs.leg(up), undefined, on), turns: tumbleWay.tips(before, "x", degrees) });
  const upright = (on: IAutoMovieFrameReference, ahead: number, up: number) => ({ root: tumbleWay.hipsAt({ x: 0, z: limbs.leg(ahead) }, limbs.leg(up), 0, on) });
  const [top, mat] = [onPart("box", "surface"), onPart("mat", "surface")] as const;
  const after: readonly AutoMovieMotionPassage.ICourse.IBeat[] = [
    beat("hurdles", 0.14, upright(worldAt({ x: 0, y: 0, z: last }), 0.22, 0.93)), beat("boards", 0.16), over("springs", 0.14, worldAt({ x: 0, y: 0, z: board }), 0.27, 0.99, 20, "boards"), over("handsDown", 0.26, top, -0.59, 0.73, 125, "springs"),
    over("inverted", 0.18, top, -0.02, 1.1, 178, "handsDown"), over("release", 0.12, top, 0.32, 1.16, 212, "inverted"), beat("feetDown", 0.48, { turns: tumbleWay.tips("release", "x", 348) }), beat("absorbed", 0.3, { ...upright(mat, -0.11, 0.74), sets: "feetDown" }),
    beat("stood", 0.5, upright(mat, 0, 0.99)),
  ];
  const seconds: number = runWay.lasts({ steps }) + after.reduce((sum, { arrives }) => sum + (typeof arrives === "number" ? arrives : 0), 0);
  const aside = (side: AutoMovieHumanSide, legs: number): sized.ILength => limbs.leg(tumbleWay.out(side) * legs);
  return companyCase("tumbling-handspring-vault", {
    seconds, persons: MOVES,
    things: () => [
      placeModel({ declaration: AutoMovieArchetypePlyoBox.create({ location: here(), id: "box", kind: "wood", height: box, width: 0.7, depth: 0.5, mass: 19 }), at: { x: 0, y: 0, z: hands }, fixed: true }),
      placeModel({ declaration: AutoMovieArchetypeExerciseMat.create({ location: here(), id: "mat", kind: "gym", length: 1.8, width: 1.2, thickness: high, mass: 6 }), at: { x: 0, y: 0, z: lands }, fixed: true }),
    ],
    does: () => [
      AutoMovieMotionPassage.course({
        id: "tumbles", location: here(), from: STAGE_START, beats: [begin!, ...beats, ...after], balanced: [{ bodies: ["a"], from: "begin", to: "leans" }, { bodies: ["a"], from: "stood", to: null }],
        contacts: [
          ...run.contacts, ...run.on("hurdles"), ...SIDES.map((side) => tumbleWay.sole(side, { x: aside(side, 0.11), z: board }, 0, { from: "boards", to: "springs", sets: side === run.last ? "hurdles" : `land${steps.length}` })),
          ...SIDES.map((side) => tumbleWay.palm(side, { x: aside(side, 0.24), z: 0 }, { from: "handsDown", to: "release", sets: "boards" }, 0, top)), ...SIDES.map((side) => tumbleWay.sole(side, { x: aside(side, 0.12), z: 0 }, 0, { from: "feetDown", to: null, sets: "release" }, mat)),
        ],
      }),
      ...inverted("tumbles/inverted"), ...flies("springs", "handsDown"), ...flies("release", "feetDown"), ...looks("tumbles/stood", AXES.ahead),
      ...SIDES.map((side) => seen.past(`${side}Palm`, onPart("box", "surface"), AXES.up, ["tumbles/handsDown", "tumbles/release"], { least: -0.01, most: 0.01 })), ...SIDES.map((side) => seen.past(`${side}Sole`, onPart("mat", "surface"), AXES.up, "tumbles/stood", { least: -0.01, most: 0.01 })),
    ],
  });
}

/** About so many legs. */
function nearLegs(share: number, within: number = 0.055): IAutoMovieStagingBound {
  return { least: limbs.leg(share - within), most: limbs.leg(share + within) };
}

/** Both feet are over the hips. */
function inverted(when: string): readonly IAutoMovieStagingStatement[] {
  return SIDES.map((side) => seen.past(`${side}Foot`, "hips", AXES.up, when, { least: limbs.leg(0.32) }));
}

/** Nothing bears the body half way between two beats. */
function flies(from: string, to: string): readonly IAutoMovieStagingStatement[] {
  return SIDES.flatMap((side) => [`${side}Palm`, `${side}ToePads`]).map((part) =>
    promised(`${part} is in the air after ${from}`, here(), { type: "between", from: at(`tumbles/${from}`), to: at(`tumbles/${to}`), share: 0.5 }, { type: "distance", from: GROUND, to: onPart("a", part), along: AXES.up }, { least: 0.02 }));
}

/** The toes point along a direction from the heels. */
function looks(when: string, along: typeof AXES.ahead | typeof AXES.back): readonly IAutoMovieStagingStatement[] {
  return SIDES.map((side) => seen.past(`${side}ToePads`, `${side}Heel`, along, when, { least: sized.of({ body: "a", from: `${side}Heel`, to: `${side}ToePads` }, 0.5) }));
}
