import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import type { IScene } from "../structures/IScene";
import { preparePlacedObject } from "./preparePlacedObject";
import { SceneBuild } from "./SceneBuild";

const { act, object, person, scene }: typeof SceneBuild = SceneBuild;

/** Aimed grip frame downrange toward the besieging trebuchet. */
const BESIEGERS_GOAL: IAutoMovieMotionFrameTarget = {
  type: "aimed",
  at: { type: "site", site: "shoulderRight" },
  toward: {
    type: "offset",
    // Above the crew on the engine's base.
    of: { type: "root", entity: "trebuchet" },
    axes: "world",
    transform: { position: { x: 0, y: 2.2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  },
  roll: { type: "root" },
};

const BESIEGERS_RECOIL: IAutoMovieMotionFrameTarget = {
  type: "offset",
  of: BESIEGERS_GOAL,
  transform: { position: { x: 0, y: 0.02, z: -0.04 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};

/**
 * An 81.3 g bolt from a reconstructed horn-composite crossbow of 1200 lb,
 * spanned by a cranequin, metres per second: Medieval Crossbows, "Shooting a
 * 1200 lb composite crossbow" (2016), https://www.youtube.com/watch?v=G2Rl9DLUfao,
 * as read off at https://myarmoury.com/talk/viewtopic.php?p=331826.
 */
const BOLT_SPEED: number = 69.3;

/**
 * Siege scene: an articulated counterweight trebuchet looses its arm toward a
 * masonry parapet wall while defenders on the wall span crossbows with stirrup
 * and cranequin, load bolts, aim and shoot downrange.
 */
export const SCENE_SIEGE: IScene = SceneBuild.lazyScene(
  {
    id: "siege",
    title: "Siege",
    summary:
      "A trebuchet looses a stone against a wall that breaks; on the wall, crossbowmen span with stirrup and cranequin and shoot.",
    setting: "troops",
    roles: {
      cor: "stirrup crossbowman",
      dev: "cranequin crossbowman",
      hal: "wall shooter",
    },
    needs: [],
    view: "three-quarter",
  },
  (compiler, about) => {
    // Drawn by hand with a foot in its stirrup, so no crank holds its string.
    const spanned = {
      ...object("cb-stirrup", "createStageStockBowProp", undefined, -1.52, -0.52, 0, 0.48, { triggerTravel: 0.004, spanning: "stirrup" }),
      fixed: true,
    };
    return scene(
      about,
      "siege",
      [
        // Stirrup spanner: braces foot in stirrup, draws string, then loads a bolt onto the nock.
        person("cor", "m1", -1.6, 0, 0, [
          act("spanStirrup", {
            crossbow: "cb-stirrup",
            hand: "right",
            foot: "left",
            approach: 0.45,
            travel: preparePlacedObject(spanned, compiler).travel("string"),
            lean: 12,
            draw: 0.9,
            release: 0.35,
          }),
          act("pickUp", { prop: "bolt-cor", handle: "nockGrip", hand: "right", lift: 0, reach: 0.4 }),
          act("loadBolt", { crossbow: "cb-load", bolt: "bolt-cor", hand: "right", carry: 0.45, releaseSeconds: 0.2, release: 0.35, setback: 0.04, retreat: 0.04 }),
          act("stand", { hold: 0.8 }),
        ]),
        // Cranequin spanner: winds cranequin crank to draw the heavy steel prod.
        person("dev", "m2", 0, 0, 0, [
          act("spanCranequin", {
            crossbow: "cb-cranequin",
            hand: "right",
            approach: 0.45,
            angle: 720,
            wind: 1.4,
            release: 0.35,
          }),
          act("stand", { hold: 1.0 }),
        ]),
        // Wall shooter: takes up a spanned crossbow, aims over the parapet and looses a bolt.
        person("hal", "f1", 1.6, 0, 0, [
          act("pickUp", { prop: "cb-shoot", handle: "grip", hand: "right", lift: 0, reach: 0.4 }),
          act("aim", { crossbow: "cb-shoot", hand: "right", goal: BESIEGERS_GOAL, raise: 0.5, hold: 0.8 }),
          act("shoot", {
            crossbow: "cb-shoot",
            hand: "right",
            goal: BESIEGERS_GOAL,
            press: 0.15,
            rise: 0.08,
            recover: 0.35,
            recoil: BESIEGERS_RECOIL,
            bolt: "bolt-hal",
            speed: BOLT_SPEED,
          }),
        ]),
      ],
      [
        // Parapet wall standing between the defenders and the besieging trebuchet.
        { ...object("wall", "createWall", "low", 0, 1.8, 0, 0, { height: 0.8, length: 2, thickness: 0.3, mass: 600 }), fixed: true },
        // Articulated counterweight trebuchet downrange, throwing arm pointing toward the wall.
        {
          ...object("trebuchet", "createSiegeEngine", "trebuchet", 0, 14, 0, 0, {
            release: 70, armMass: 450, frameWidth: 2, winchRadius: 0.4, winchRatio: 15, mass: 6000,
          }),
          fixed: true,
        },
        object("stone", "createStageStoneProp", undefined, 1.4, 13.5, 0),
        // Crossbow and bolt for stirrup spanning and bolt loading.
        spanned,
        {
          ...object("cb-load", "createStageStockBowProp", undefined, -1.76, -0.48, 0, 0.90, { triggerTravel: 0.004, spanning: "stirrup" }),
          fixed: true,
        },
        {
          ...object("bolt-cor", "createStageShaftToken", "bolt", -1.80, 0.25, 0, 0.90, {
            model: "nmm11461", headWidth: 0.014, mass: 0.068, pinch: 0.03,
          }),
          rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
        },
        // Crossbow for cranequin winding.
        {
          ...object("cb-cranequin", "createStageStockBowProp", undefined, -0.05, -0.08, 0, 0.9, { triggerTravel: 0.004, spanning: "cranequin" }),
          fixed: true,
        },
        // Crossbow and bolt for parapet aiming and shooting.
        object("cb-shoot", "createStageStockBowProp", undefined, 1.42, 0.72, 180, 0.95, { triggerTravel: 0.004, spanning: "cranequin" }),
        object("bolt-hal", "createStageShaftToken", "bolt", 1.4, 0.5, 0, 1.4, {
          model: "nmm11461", headWidth: 0.014, mass: 0.068, pinch: 0.03,
        }),
      ],
    );
  },
);
