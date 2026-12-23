import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";
import { AutoMovieMotionHumanPace } from "@automovie/motions";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { ScenePistol } from "./ScenePistol";
import { SCENE_GESTURES } from "./SCENE_GESTURES";
import { SceneFight } from "./SceneFight";

const { act, arm, at, counter, object, person, scene, sheathed, staged, to }: typeof SceneBuild =
  SceneBuild;
const { site }: typeof SceneFight = SceneFight;

const IDENTITY_ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const;

/** A short lunge that recovers at once, metres. */
const LUNGE: number = 0.35;

/** Mac returns to his opening mark after recovering his balance. */
const MAC_MARK: number = 0.52;

/** A fencer's longsword in the sword hand. */
const RED_SWORD = { blade: "swordR", side: "right" } as const;
const BLU_SWORD = { blade: "swordB", side: "right" } as const;

/** The combat scenes of the lexicon's blade, stage-fight and firearm families. */
export const SCENES_FIGHT: readonly IScene[] = [
  staged(
    {
      id: "longsword-duel",
      title: "Longsword duel",
      summary:
        "Two fencers draw their longswords from the hip and fight in the German school: guards from the roof and in plough, an advance and a lunge met by a parry at its instant, a wind met in a bind, a feint and a riposte, the guard in ox and a retreat, a void step back and the fool.",
      setting: "combat",
      roles: { red: "fencer", blu: "fencer" },
      needs: [],
      view: "side",
      skill: "novice",
      featured: 7,
    },
    "duel",
    { red: "m1", blu: "m2" },
    ({ red, blu }) => ({ performers: [
      person("red", red.body, 0, 0, 0, [
        SceneBuild.unsheathe("swordR"),
        act("enGarde", { ...RED_SWORD, hold: 0.5 }),
        act("fencingGuard", { ...RED_SWORD, guard: "shoulder", hold: 0.5 }),
        act("stageBladeFootwork", { direction: "forward", lead: "left" }),
        act(
          "lunge",
          { ...RED_SWORD, target: site("blu", "chestLeft"), parried: true, travel: LUNGE, lead: "left" },
          { anchor: "lunge" },
        ),
        act(
          "thrust",
          { ...RED_SWORD, target: site("blu", "chestRight"), parried: true, advance: "step", lead: "left" },
          { anchor: "wind" },
        ),
        // Hold the mark through the partner's feint and reply before retreating.
        act("fencingGuard", { ...RED_SWORD, guard: "ox", hold: 3.5 }),
        act("stageBladeFootwork", { direction: "back", lead: "left" }),
      ]),
      // Their arms' and a blade's length apart after the step in, so the lunge
      // brings the point to the parry before Blu.
      person("blu", blu.body, 0, 1.8 * (arm(red.measure) + arm(blu.measure)), 180, [
        SceneBuild.unsheathe("swordB"),
        act("enGarde", { ...BLU_SWORD, hold: 0.5 }),
        act("fencingGuard", { ...BLU_SWORD, guard: "middle", hold: 0.5 }),
        act(
          "parry",
          { ...BLU_SWORD, line: { against: { performer: "red", action: "lunge" } } },
          { sync: { of: "lunge", align: "stroke" } },
        ),
        act(
          "bind",
          { ...BLU_SWORD, line: { against: { performer: "red", action: "wind" } }, hold: 0.5 },
          { sync: { of: "wind", align: "stroke" } },
        ),
        act("fencingCut", {
          ...BLU_SWORD,
          from: "above",
          target: site("red", "shoulderLeft"),
          outcome: { type: "feint", share: 0.5 },
          advance: "lunge",
          lead: "left",
        }),
        act("riposte", { ...BLU_SWORD, target: site("red", "chestRight"), advance: "step", lead: "left" }),
        act("stageBladeFootwork", { direction: "back", lead: "left" }),
        act("fencingGuard", { ...BLU_SWORD, guard: "low", hold: 0.5 }),
      ]),
    ], objects: [
      sheathed("swordR", "longsword", "red", "left"),
      sheathed("swordB", "longsword", "blu", "left"),
    ] }),
  ),
  scene(
    {
      id: "bar-fight",
      title: "Bar fight",
      summary:
        "A stage fight between two brawlers: a grab and a headlock, a shove and the stumble back, a slap and the head turned by it, each reaction at its blow's contact, a mimed bat swing ducked and dodged at its instant, and a bystander who startles and dives for cover.",
      setting: "combat",
      roles: { joe: "brawler", mac: "brawler", ned: "bystander" },
      needs: [],
    },
    "bar-fight",
    [
      person("joe", "m2", 0, 0, 0, [
        act(
          "grab",
          {
            approach: 0.35,
            hold: 0.4,
            withdraw: 0.35,
            side: "left",
            target: site("mac", "upperArmRight"),
          },
          { anchor: "grab" },
        ),
        act("headlock", {
          approach: 0.4,
          hold: 0.8,
          withdraw: 0.4,
          partner: "mac",
          side: "right",
          neck: "neckLeft",
          backOfHead: "headBack",
        }),
        // Mac steps away at contact. Watch him recover and return to his mark.
        act(
          "shove",
          {
            approach: 0.3,
            hold: 0,
            withdraw: 0.35,
            hand: "right",
            target: site("mac", "sternum"),
          },
          { anchor: "shove" },
        ),
        act("look", {
          target: site("mac", "face"),
          recruit: "auto",
          track: "live",
          hanging: ["left", "right"],
          rise: 0.3,
          hold: 3.4,
          fall: 0.3,
        }),
        act(
          "slap",
          {
            approach: 0.3,
            hold: 0.12,
            withdraw: 0.35,
            hand: "right",
            target: site("mac", "cheekLeft"),
          },
          { anchor: "slap" },
        ),
        act(
          "clubSwing",
          {
            side: "right",
            target: site("mac", "shoulderLeft"),
            outcome: { type: "land" },
            speed: 7,
            swing: 110,
            windup: {
              target: {
                type: "proportional",
                of: { type: "link", link: "rightUpperArm" },
                axes: "heading",
                x: { shares: { upperArm: -0.6 } },
                z: { shares: { forearm: 0.4 } },
              },
            },
            windupSeconds: 0.25,
            delivery: 0.25,
            follow: 0.08,
            followSeconds: 0.08,
            recovery: 0.4,
          },
          { anchor: "swing" },
        ),
      ]),
      person("mac", "m1", 0, MAC_MARK, 180, [
        act(
          "grabbed",
          {
            target: at("joe", "palmLeft"),
            ...SCENE_GESTURES.trunkGives,
          },
          { sync: { of: "grab" } },
        ),
        act(
          "shoved",
          { target: at("joe", "palmRight"), speed: 0.8 },
          { sync: { of: "shove" } },
        ),
        act("walk", { to: to(0, MAC_MARK), face: 180, pace: AutoMovieMotionHumanPace.FAST }),
        act(
          "slapped",
          {
            target: at("joe", "palmRight"),
            ...SCENE_GESTURES.headGives,
          },
          { sync: { of: "slap" } },
        ),
        act(
          "duck",
          {
            depth: { type: "knee", degrees: 75 },
            pitch: 30,
            descend: 0.35,
            hold: 0.3,
            ascend: 0.35,
          },
          { sync: { of: "swing", offset: -0.2 } },
        ),
        act("dodge", { side: "right", length: 0.14, leadSeconds: 0.25, followSeconds: 0.25 }),
      ]),
      person("ned", "f1", 2, 1, 270, [
        act("startle", SCENE_GESTURES.cover),
        act("diveForCover", { kneel: 1.2, stage: 1.2, hold: 1, from: "standing" }),
      ]),
    ],
  ),
  scene(
    {
      id: "standoff",
      title: "Standoff",
      summary:
        "Two gunmen face each other across a saloon: one takes a handgun off the bar, brings it to high ready, takes aim and fires one shot; the other takes his own off the far bar, holds at high ready, lays it down and surrenders.",
      setting: "combat",
      roles: { gun: "gunman", ace: "gunman" },
      needs: [],
      view: "side",
    },
    "standoff",
    [
      person("gun", "m1", 0, 0, 0, [
        act("draw", { prop: "pistol", hand: "right", lift: 0.15, reach: 0.4, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("present", {
          gun: "pistol",
          hand: "right",
          goal: ScenePistol.sight("highReady", site("ace", "sternum")),
          raise: 0.7,
          hold: 1,
        }),
        act("present", {
          gun: "pistol",
          hand: "right",
          goal: ScenePistol.sight("aim", site("ace", "sternum")),
          raise: 0.7,
          hold: 1,
        }),
        act("fire", {
          gun: "pistol",
          hand: "right",
          goal: ScenePistol.sight("aim", site("ace", "sternum")),
          recoil: ScenePistol.sight("recoil", site("ace", "sternum")),
          press: 0.1,
          rise: 0.07,
          recover: 0.25,
        }),
      ]),
      person("ace", "m2", 0, 6, 180, [
        act("draw", { prop: "pistolB", hand: "right", lift: 0.15, reach: 0.4, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("present", {
          gun: "pistolB",
          hand: "right",
          goal: ScenePistol.sight("highReady", site("gun", "sternum")),
          raise: 0.7,
          hold: 1.5,
        }),
        act("holster", {
          type: "world",
          prop: "pistolB",
          hand: "right",
          to: { x: 0.18, y: SceneBuild.COUNTER_TOP, z: 5.7 },
          carry: 0.45,
          releaseSeconds: 0.2,
          release: 0.35,
          setback: 0.05,
          retreat: 0.05,
        }),
        act("surrender", { raise: 0.6, hold: 1.2 }),
      ]),
    ],
    [
      ...counter("bar", "pistol", "createHandgun", "fullSize", 0, 0, {
        model: "g17", triggerTravel: 0.0125, gripDepth: 0.052,
      }),
      object("farBar", "createTable", "counter", 0, 5.47, 0, 0, { length: 1.8, mass: 65 }),
      object(
        "pistolB",
        "createHandgun",
        "fullSize",
        0.18,
        5.7,
        180,
        SceneBuild.COUNTER_TOP,
        { model: "g17", triggerTravel: 0.0125, gripDepth: 0.052 },
      ),
    ],
  ),
  scene(
    {
      id: "firing-range",
      title: "Firing range",
      summary:
        "Three shooters each take a handgun off their bench: low ready, an aim, a shot, the support palm pressed once to the magazine well, and high ready.",
      setting: "combat",
      roles: { f1: "shooter", f2: "shooter", f3: "shooter" },
      needs: [],
      skill: "novice",
    },
    "range",
    [-2.2, 0, 2.2].map(
      (x: number, i: number): SceneBuild.Performer => {
        const gun: string = `gun${i + 1}`;
        const mark: IAutoMovieMotionFrameTarget = {
          type: "world",
          transform: {
            position: { x, y: 1.4, z: 10 },
            rotation: IDENTITY_ROTATION,
          },
        };
        return person(`f${i + 1}`, ["m1", "f1", "m2"][i]!, x, 0, 0, [
          act("draw", { prop: gun, hand: "right", lift: 0.15, reach: 0.4, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
          act("present", {
            gun,
            hand: "right",
            goal: ScenePistol.sight("lowReady", mark),
            raise: 0.7,
            hold: 1,
          }),
          act("present", {
            gun,
            hand: "right",
            goal: ScenePistol.sight("aim", mark),
            raise: 0.7,
            hold: 1,
          }),
          act("fire", {
            gun,
            hand: "right",
            goal: ScenePistol.sight("aim", mark),
            recoil: ScenePistol.sight("recoil", mark),
            press: 0.1,
            rise: 0.07,
            recover: 0.25,
          }),
          act("touch", {
            approach: 0.35,
            hold: 0.25,
            withdraw: 0.35,
            hands: [
              {
                side: "left",
                surface: "palm",
                shape: "flat",
                target: { type: "site", entity: gun, site: "magazine" },
              },
            ],
          }),
          act("present", {
            gun,
            hand: "right",
            goal: ScenePistol.sight("highReady", mark),
            raise: 0.7,
            hold: 1,
          }),
        ]);
      },
    ),
    [-2.2, 0, 2.2].flatMap(
      (x: number, i: number): IPlaygroundComposition.IObject[] =>
        counter(
          `bench${i + 1}`,
          `gun${i + 1}`,
          "createHandgun",
          "compact",
          x,
          0,
          { model: "g19", triggerTravel: 0.0125, gripDepth: 0.05 },
        ),
    ),
  ),
];
