import { AutoMovieArchetypeBow } from "@automovie/archetypes";
import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../package/SceneArchetype";
import type { IScene } from "../structures/IScene";
import { preparePlacedObject } from "./preparePlacedObject";
import { prepareTabletop } from "./prepareTabletop";
import { SceneBuild } from "./SceneBuild";
import { sceneFrame } from "./sceneFrame";

const { act, object, person, rested, staged }: typeof SceneBuild = SceneBuild;

/** The crossbow drawn by hand with a foot in its stirrup, so no crank holds its string. */
const STIRRUP_BOW = {
  producer: "createStageStockBowProp", params: { triggerTravel: 0.004, spanning: "stirrup" },
} as const;

/** The crossbow whose crank holds its string. */
const CRANKED_BOW = {
  producer: "createStageStockBowProp", params: { triggerTravel: 0.004, spanning: "cranequin" },
} as const;

/** A bolt after a museum piece. */
const BOLT = {
  producer: "createStageShaftToken", kind: "bolt",
  params: { model: "nmm11461", headWidth: 0.014, mass: 0.068, pinch: 0.03 },
} as const;

/** From the butt to the pin that the crank turns on, metres. */
const CRANK_PIN: number =
  AutoMovieArchetypeBow.CROSSBOW.stock - AutoMovieArchetypeBow.CROSSBOW.nut - AutoMovieArchetypeBow.CROSSBOW.axle;

/** A workbench by a defender, 1.2 m long. */
function bench(subject: string): IPlaygroundComposition.IObject {
  return { ...object(subject, "createTable", "workbench", 0, 0, 0, 0, { mass: 50 }), fixed: true };
}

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
export const SCENE_SIEGE: IScene = staged(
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
  "siege",
  { cor: "m1", dev: "m2", hal: "f1" },
  ({ cor, dev, hal }, compiler) => {
    /** @todo This crossbow lies in the air, level at knee height. Stand it on its stirrup, nose down, and let the man bend to its string (`knees`, `both` and a deeper `lean`), once that bend can be judged as it plays. */
    const spanned: IPlaygroundComposition.IObject = {
      ...object("cb-stirrup", STIRRUP_BOW.producer, undefined, -1.52, -0.52, 0, 0.48, STIRRUP_BOW.params),
      fixed: true,
    };
    // The bench of the stirrup spanner stands at his right hand and leaves the
    // floor before him to the bow that he spans.
    const corBench = SceneBuild.before(bench("cor-bench"), { x: -1.6, z: 0, yaw: -90, measure: cor.measure }, { distance: 0.35 }, compiler);
    const devBench = SceneBuild.before(bench("dev-bench"), { x: 0, z: 0, yaw: 0, measure: dev.measure }, {}, compiler);
    const halBench = SceneBuild.before(bench("hal-bench"), { x: 1.6, z: 0, yaw: 0, measure: hal.measure }, {}, compiler);
    const corTop = prepareTabletop(corBench, compiler);
    const nock: number = SceneArchetype.model({ ...spanned, subject: "cb-load" }, undefined, compiler).affordance("nock").frame.translation.z;
    return {
      performers: [
        // Stirrup spanner: braces foot in stirrup, draws string, then loads a bolt onto the nock.
        person("cor", cor.body, -1.6, 0, 0, [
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
        person("dev", dev.body, 0, 0, 0, [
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
        person("hal", hal.body, 1.6, 0, 0, [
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
      objects: [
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
        // Crossbow and bolt for stirrup spanning and bolt loading. Both lie on
        // the bench and point at the besiegers, the nock a hand's reach ahead
        // of the shoulder and the bolt by the near edge.
        spanned,
        corBench,
        rested(corTop.lay({ subject: "cb-load", ...STIRRUP_BOW, yaw: 90, fixed: true }, 0.25 - nock, 0.1), compiler),
        rested(corTop.lay({
          subject: "bolt-cor", ...BOLT, rotation: sceneFrame.axisAngle({ x: 0, y: 0, z: 1 }, -90),
        }, -0.1, 0.025), compiler),
        // Crossbow for cranequin winding: across the bench, its bow past the
        // man's right arm and the crank's pin ahead of his right shoulder.
        devBench,
        rested(prepareTabletop(devBench, compiler).lay(
          { subject: "cb-cranequin", ...CRANKED_BOW, yaw: -90, fixed: true },
          CRANK_PIN - dev.measure.shoulderHalfWidth, 0.17,
        ), compiler),
        // Crossbow for parapet aiming and shooting: it points over the parapet,
        // its butt a little over the near edge so that the grip comes closer.
        halBench,
        rested(prepareTabletop(halBench, compiler).lay(
          { subject: "cb-shoot", ...CRANKED_BOW }, -hal.measure.shoulderHalfWidth, -0.08,
        ), compiler),
        // Its bolt lies on it, the nock on the string.
        {
          ...object("bolt-hal", BOLT.producer, BOLT.kind, 1.6, 0, 0, 0, BOLT.params),
          mounted: { prop: "cb-shoot", point: "nock", offset: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        },
      ],
    };
  },
);
