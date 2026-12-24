import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieBodyMeasure, IAutoMovieMotionFrameTarget } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { ScenePistol } from "./ScenePistol";
import type { SceneBuildTypes } from "./SceneBuildTypes";
import { StageBuild } from "./StageBuild";

const {
  act,
  person,
  staged,
}: typeof SceneBuild = SceneBuild;

/** The range-counter shooter's mark downrange: a point at chest height ten metres ahead, world. */
const DOWNRANGE: IAutoMovieMotionFrameTarget = SceneBuild.world(0, 1.4, 10);

/** Where a shooter stands on the range, metres ahead of the origin. */
const RANGE_STAND: number = 0.12;

/** The range's counter before a shooter and the handgun that waits on it. */
function rangeCounter(measure: IAutoMovieBodyMeasure, compiler: AutoMovieCompiler): IPlaygroundComposition.IObject[] {
  return SceneBuild.counter("counter", { x: 0, z: RANGE_STAND, yaw: 0, measure }, [{
    subject: "gun", producer: "createHandgun", kind: "compact",
    params: { model: "g19", triggerTravel: 0.0125, gripDepth: 0.05 },
  }], compiler);
}

/** Handgun presentation downrange to aim, high ready or low ready. */
function presentParams(
  carriage: "aim" | "highReady" | "lowReady",
  hold: number = 1,
): SceneBuildTypes.ActionParams<"present"> {
  return {
    gun: "gun",
    hand: "right",
    goal: ScenePistol.sight(carriage, DOWNRANGE),
    raise: 0.7,
    hold,
  };
}

/** The combat scenes of the lexicon's blade, sword, melee and firearm-handling rows: two drills and a handgun drawn, reloaded and put back. */
export const SCENES_BLADES: readonly IScene[] = [
  StageBuild.scene(
    {
      id: "sword-drill",
      title: "Sword drill",
      summary: "Two fencers draw their swords, drill cuts, thrusts, guards and parries side by side, and sheathe them.",
      setting: "combat",
      roles: { ari: "fencer", ben: "fencer" },
    },
    [
      ...StageBuild.shows("ari", "m-average", { x: -1.4 }, ["handling-draw-from-carrier", "blade-guard-middle-right", "blade-cut-aboveForehand-right", "blade-thrust-right", "blade-footwork-right", "blade-guard-low-then-high", "handling-put-down-aperture"]),
      ...StageBuild.shows("ben", "f-average", { x: 1.4 }, ["handling-draw-from-carrier", "blade-guard-shoulder-right", "blade-parry-highOutside-right", "blade-cut-above-right", "blade-thrust-with-a-step", "blade-guard-low-right", "handling-put-down-aperture"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "knife-drill",
      title: "Knife drill",
      summary: "Two trainees drill slashes and stabs while advancing, traversing and retreating.",
      setting: "combat",
      roles: { cal: "trainee", dee: "trainee" },
    },
    [
      ...StageBuild.shows("cal", "m-average", { x: -1.4 }, ["blade-en-garde", "blade-knifeSlash", "blade-knifeBackslash", "blade-footwork-forward", "blade-knifeStab", "blade-footwork-right", "blade-knifeSlash", "blade-footwork-back"]),
      ...StageBuild.shows("dee", "f-average", { x: 1.4 }, ["blade-stabOverhand", "blade-footwork-forward", "blade-knifeStab", "blade-footwork-right", "blade-stabOverhand", "blade-footwork-back"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "range-counter",
      title: "Range drill",
      summary: "A shooter draws a handgun, fires downrange from two ready positions and holsters it.",
      setting: "combat",
      roles: { eve: "shooter" },
    },
    StageBuild.shows("eve", "f-average", {}, ["firearm-draw", "firearm-present-lowReady", "firearm-present-aim", "firearm-fire-round", "firearm-fire-round", "firearm-present-highReady", "firearm-present-aim", "firearm-fire-round", "firearm-holster"]),
  ),
  staged(
    {
      id: "reload-drill",
      title: "Reload drill",
      summary:
        "A shooter takes a handgun from the range counter, presses the support palm once to the magazine well and lays the gun back down.",
      setting: "combat",
      roles: { fil: "shooter" },
      needs: [],
    },
    "reload-drill",
    { fil: "m2" },
    ({ fil }, compiler) => {
      const objects = rangeCounter(fil.measure, compiler);
      const { x, y, z } = objects[1]!;
      return { objects, performers: [
      person("fil", fil.body, 0, RANGE_STAND, 0, [
        act("draw", { prop: "gun", hand: "right", lift: 0.15, reach: 0.4, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("present", presentParams("lowReady")),
        /** @todo Waits for a handgun whose magazine is a thing of its own. Then the hand takes the empty one out and seats a full one, in place of this touch. */
        act("touch", {
          approach: 0.35,
          hold: 0.25,
          withdraw: 0.35,
          hands: [
            {
              side: "left",
              surface: "palm",
              shape: "flat",
              target: { type: "site", entity: "gun", site: "magazine" },
            },
          ],
        }),
        act("holster", {
          type: "world",
          prop: "gun",
          hand: "right",
          // Back to where it lay.
          to: { x, y: y!, z },
          carry: 0.45,
          releaseSeconds: 0.2,
          release: 0.35,
          setback: 0.05,
          retreat: 0.05,
        }),
      ]),
    ] };
    },
  ),
];
