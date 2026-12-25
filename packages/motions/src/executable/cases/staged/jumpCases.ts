import { AutoMovieArchetypePlyoBox } from "@automovie/archetypes";
import type { IAutoMovieFrameMass, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_GRAVITY } from "../../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import { limbs } from "./limbs";
import { promised } from "./promised";

/** A leap leaves one foot, rises to its height and lands with both on its mark. */
export function jumpCases(): readonly IStagedCase[] {
  return [
    leap("forward", { foot: "right", box: false }),
    leap("forward-other-foot", { foot: "left", box: false }),
    leap("onto-box", { foot: "right", box: true }),
  ];
}

/** @param props.foot The foot that pushes off last. */
function leap(name: string, { foot, box }: { readonly foot: "left" | "right"; readonly box: boolean }): IStagedCase {
  return {
    name: `jump-${name}`,
    stage: (person) => {
      const placed: IPlacedModel = placePerson({ id: "a", person, at: { x: 0, y: 0, z: 0 } });
      const target: IPlacedModel | null = box ? placeModel({
        declaration: AutoMovieArchetypePlyoBox.create({ location: here(), id: "box", height: BOX, width: 0.7, depth: 0.55, mass: 19 }),
        at: MARK, fixed: true,
      }) : null;
      const ground: number = box ? BOX : 0;
      // Over the place of the push. The leap onto the box has a quarter of a metre to come down.
      const apex: number = box ? BOX + 0.25 : 0.35;
      const [up, down] = [apex, apex - ground].map((height) => Math.sqrt((2 * height) / STAGE_GRAVITY)) as [number, number];
      const free: "left" | "right" = otherOf(foot);
      const mark = (x: number): IAutoMovieFrameReference => (box ? shifted(onPart("box", "top"), { x }) : worldAt({ ...MARK, x }));
      const hips = (y: number, z: number): IAutoMovieMotionPlacing => ({ frame: onPart("a"), in: { type: "world" }, place: { x: 0, y, z }, facing: 0, spread: { distance: 0.05, angle: 5 } });
      const beat = (id: string, arrives: number, root: IAutoMovieMotionPlacing | null = null, sets: string | null = null, named: readonly IAutoMovieMotionPlacing[] = []) =>
        ({ name: id, arrives, sets, turns: null, root, named, joints: [], free: [] });
      const lifted = (side: "left" | "right", y: number): IAutoMovieMotionPlacing => ({ frame: onPart("a", `${side}Sole`), in: { type: "world" }, place: { y }, spread: { distance: 0.05, angle: 5 } });
      const stood = (end: string, to: string) => ({ a: onPart("ground", "top"), b: onPart("a", end), hold: keptFrom(STAGE_START), from: "begin", to, sets: null });
      const mass: IAutoMovieFrameMass = { type: "mass", bodies: ["a"] };
      const rises = (from: IAutoMovieInstantReference, to: IAutoMovieFrameReference) => ({ type: "distance" as const, from: held(to, from), to, along: AXES.up });
      return {
        seconds: 2.4,
        bodies: [GROUND, placed.body, ...(target === null ? [] : [target.body])], declarations: [placed.declaration, ...(target === null ? [] : [target.declaration])],
        statements: [
          AutoMovieMotionPassage.course({
            id: "jump", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "settled", to: null }],
            beats: [
              // The free leg swings up ahead of the last push, and the knees are drawn up a little in the air.
              beat("low", 0.4, hips(0.82 * placed.height, 0.05), "begin"), beat("takeoff", 0.3, null, "low", [lifted(free, 0.1)]),
              beat("apex", up, null, "takeoff", [lifted("left", apex + 0.1), lifted("right", apex + 0.1)]),
              beat("touchdown", down), beat("absorbed", 0.2, hips(ground + 0.82 * placed.height, MARK.z), "touchdown"),
              beat("settled", 0.4, hips(ground + 0.98 * placed.height, MARK.z)),
            ],
            contacts: [
              // Both feet bear it down. Then the ball of one foot alone gives the last push.
              stood(`${free}Sole`, "low"), stood(`${free}ToePads`, "low"), stood(`${foot}Sole`, "low"), stood(`${foot}ToePads`, "takeoff"),
              ...SIDES.map((side) => ({ a: mark(0.1 * outOf(side)), b: onPart("a", `${side}Sole`), from: "touchdown", to: null, sets: null })),
            ],
          }),
          promised("the other foot is up", here(), { type: "between", from: at("jump/low"), to: at("jump/takeoff"), share: 0.95 },
            { type: "distance", from: onPart("ground", "top"), to: onPart("a", `${free}Sole`), along: AXES.up }, { least: limbs.leg(0.006) }),
          promised("it rises to its height", here(), at("jump/apex"), rises(at("jump/takeoff"), mass), { least: apex - 0.06, most: apex + 0.06 }),
          ...SIDES.flatMap((side) => [`${side}Sole`, `${side}ToePads`]).map((part) =>
            promised(`${part} is in the air`, here(), at("jump/apex"), { type: "distance", from: onPart("ground", "top"), to: onPart("a", part), along: AXES.up }, { least: limbs.leg(0.022) })),
          promised("it ends standing", here(), at("jump/end"), { type: "distance", from: onPart("ground", "top"), to: onPart("a"), along: AXES.up }, { least: ground + 0.92 * placed.height }),
        ],
      };
    },
  };
}

/** Metres of the box that is jumped onto. */
const BOX: number = 0.3;

/** Where the leap lands. */
const MARK: IAutoMovieVector3 = { x: 0, y: 0, z: 0.9 };
