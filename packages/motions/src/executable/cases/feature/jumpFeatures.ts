import { AutoMovieArchetypePlyoBox } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanJumping } from "../../../templates/locomotion/walking/AutoMovieMotionHumanJumping";
import { actPromises as See } from "../internal/actPromises";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Jump = AutoMovieMotionHumanJumping.IJump;

/** A leap leaves one foot, rises to its height, turns as it is asked and lands on its mark. */
export function jumpFeatures(
  stage?: Pick<Jump, "apex" | "push" | "foot" | "recover">,
): readonly IMotionFeatureCase[] {
  const jump = { ...(stage ?? DEFAULT_JUMP), to: MARK };
  return [
    leap("forward", jump, []),
    leap("forward-other-foot", { ...jump, foot: jump.foot === "left" ? "right" : "left" }, []),
    leap("onto-box", { ...jump, apex: BOX + 0.25, to: { ...MARK, y: BOX }, on: "box" }, [
      See.lifts(See.root("a"), { type: "film", bound: "start" }, { type: "film", bound: "end" }, BOX),
      { type: "contact", part: "leftFoot", with: "box", open: true, during: { type: "at", instants: ["touchdown", "settled"] } },
      { type: "contact", part: "rightFoot", with: "box", open: true, during: { type: "at", instants: ["touchdown", "settled"] } },
    ], [socialActCase.fixture("box", AutoMovieArchetypePlyoBox.create({
      location: here(), kind: "wood", height: BOX, width: 0.7, depth: 0.55, mass: 19,
    }), socialActCase.at(MARK.x, 0, MARK.z))]),
    // Head over heels, each way, and once round the long axis.
    ...TURNS.map(({ name, rotation, along, toward }) => leap(name, { ...jump, apex: 0.75, rotation: { shape: "straight", ...rotation } }, [
      {
        type: "circles", point: rotation.twist === undefined ? { type: "region", region: "crown" } : See.joint("a", "leftUpperArm"),
        about: See.joint("a", rotation.twist === undefined ? "hips" : "neck"), along, count: 1,
        during: { type: "between", from: "takeoff", to: "touchdown" },
      },
      // Which way it sets off.
      See.past(
        rotation.twist === undefined ? ["a", "crown"] : See.joint("a", "rightUpperArm"),
        rotation.twist === undefined ? See.joint("a", "hips") : See.joint("a", "leftUpperArm"), toward,
        { type: "at", instants: [{ type: "share", from: "takeoff", to: "touchdown", share: 0.25 }] },
      ),
    ])),
  ];
}

/** One leap from a stance, with what holds for each of them. */
function leap(
  name: string, jump: Jump, seen: readonly IMotionFeaturePromise[], props?: NonNullable<IMotionFeatureCase["props"]>,
): IMotionFeatureCase {
  const free = jump.foot === "left" ? "rightFoot" : "leftFoot";
  return {
    name: `jump-${name}`,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    ...(props === undefined ? {} : { props }),
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "jump",
      location: here(),
      ...AutoMovieMotionHumanJumping.jump(jump),
    }),
    promises: [
      { type: "order", instants: ["takeoff", "apex", "touchdown", "settled"] },
      {
        type: "height",
        bones: ["leftFoot", "leftToes", "rightFoot", "rightToes"],
        during: { type: "at", instants: ["apex"] },
        minimum: 0,
      },
      {
        type: "travel", point: See.root("a"), measure: "height", from: "takeoff", to: "apex",
        minimum: jump.apex - Tolerance.FILM_SITE, maximum: jump.apex + Tolerance.FILM_SITE,
      },
      // The other foot is up while the last push goes through this one.
      {
        type: "height", bones: [free], minimum: 0,
        during: { type: "at", instants: [{ type: "share", from: { type: "film", bound: "start" }, to: "takeoff", share: 0.95 }] },
      },
      ...seen,
      {
        type: "meet",
        a: { type: "joint", bone: "hips" },
        b: { type: "world", point: MARK },
        during: { type: "at", instants: ["settled"] },
        on: "floor",
        within: 0.02,
      },
      { type: "end", base: "standing" },
    ],
  };
}

/** Metres of the box that is jumped onto. */
const BOX: number = 0.3;

/** A turn, the axis it is counted about and where the head or the right shoulder is a quarter of the way through. */
const TURNS: readonly {
  name: string;
  rotation: Omit<NonNullable<Jump["rotation"]>, "shape">;
  along: IAutoMovieVector3;
  toward: IAutoMovieVector3;
}[] = [
  { name: "somersault-forward", rotation: { somersault: 1 }, along: { x: 1, y: 0, z: 0 }, toward: { x: 0, y: 0, z: 1 } },
  { name: "somersault-backward", rotation: { somersault: 1, way: "backward" }, along: { x: 1, y: 0, z: 0 }, toward: { x: 0, y: 0, z: -1 } },
  { name: "somersault-left", rotation: { somersault: 1, way: "left" }, along: { x: 0, y: 0, z: 1 }, toward: { x: 1, y: 0, z: 0 } },
  { name: "somersault-right", rotation: { somersault: 1, way: "right" }, along: { x: 0, y: 0, z: 1 }, toward: { x: -1, y: 0, z: 0 } },
  { name: "twist", rotation: { twist: 1 }, along: { x: 0, y: 1, z: 0 }, toward: { x: 0, y: 0, z: 1 } },
];

/** Where the leap lands: 0.9 m ahead of the origin. */
const MARK: IAutoMovieVector3 = { x: 0, y: 0, z: 0.9 };

const DEFAULT_JUMP: Pick<Jump, "apex" | "push" | "foot" | "recover"> = {
  foot: "right",
  apex: 0.35,
  push: 0.3,
  recover: 0.4,
};
