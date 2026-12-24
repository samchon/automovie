import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";
import { AutoMovieMotionHumanPace } from "@automovie/motions";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../package/SceneArchetype";
import type { IScene } from "../structures/IScene";
import { prepareTabletop } from "./prepareTabletop";
import { SceneBuild } from "./SceneBuild";
import { StageBuild } from "./StageBuild";

const { act, object, person, staged, to }: typeof SceneBuild = SceneBuild;
const { scene, shows }: typeof StageBuild = StageBuild;

/** A spoon lying flat and transverse (+X) on the counter, bowl up, palm-down grip. */
const SPOON_TRANSVERSE = { x: -0.5, y: -0.5, z: -0.5, w: 0.5 } as const;

/** A fixture keeps its authored frame while hands use its contacts. */
function fixture(
  subject: string,
  producer: string,
  kind: string,
  x: number,
  z: number,
  yaw: number = 0,
  y: number = 0,
  params?: Record<string, IPlaygroundComposition.IObjectParameter>,
): IPlaygroundComposition.IObject {
  return { ...object(subject, producer, kind, x, z, yaw, y, params), fixed: true };
}

/** Degrees the washer's door is opened, short of its stop, and closed by again. */
const WASHER_SWING: number = 94;

/** Move the same hinge's riding handle by a relative swing in degrees. */
function washerDoor(
  hand: AutoMovieHumanSide,
  swing: number,
): SceneBuild.Action {
  return act("operate", {
    type: "drive",
    target: { type: "site", entity: "washer", site: "doorHandle" },
    effector: { type: "hand", side: hand, surface: "grip" },
    mechanism: { type: "swing", angle: swing },
    reach: 0.35,
    gripClosed: 0.14,
    stroke: 0.55,
    relax: 0.35,
  });
}

/**
 * Three played household sequences with real object handoffs.
 *
 * Charades supplies the everyday task taxonomy and ParaHome shows connected
 * stages and operated household fixtures.
 *
 * https://arxiv.org/abs/1604.01753 https://jlogkim.github.io/parahome/
 * https://pubmed.ncbi.nlm.nih.gov/2753016/
 * https://pubmed.ncbi.nlm.nih.gov/11733124/
 */
const KITCHEN_PREP_ABOUT: SceneBuild.IAbout = {
  id: "kitchen-prep-and-clear",
  title: "Kitchen prep and cleanup",
  summary:
    "A cook stirs a saucepan, sets the spoon in a cleanup tray, and clears the counter.",
  setting: "work",
  roles: { cook: "cook" },
  needs: [],
};

const KITCHEN_PREP_AND_CLEAR: IScene = staged(
  KITCHEN_PREP_ABOUT,
  "kitchen-prep-and-clear",
  { cook: "f1" },
  ({ cook }, compiler) => {
    const right: number = -cook.measure.shoulderHalfWidth;
    const counter = SceneBuild.before(fixture("counter", "createTable", "counter", 0, 0, 0, 0, { length: 1.8, mass: 65 }),
      { x: 0, z: 0, yaw: 0, measure: cook.measure }, { gap: SceneBuild.STEP_BACK }, compiler);
    const top = prepareTabletop(counter, compiler);
    // The pan stands on the stirring right hand's side, as the useTool law's
    // own stir case stages it: stirred at the body's midline, the right
    // forearm would cross the belly.
    const pan = top.lay({ subject: "pan", producer: "createVessel", kind: "saucepan", params: { mass: 1.2 }, fixed: true }, right, 0.1075);
    const panModel: SceneArchetype.Model = SceneArchetype.model(pan, undefined, compiler);
    const panInside = panModel.affordance("inside");
    const panRim = panModel.affordance("rim");
    const stirCentre: IAutoMovieMotionFrameTarget = {
      type: "offset",
      of: { type: "site", entity: "pan", site: "inside" },
      axes: "world",
      transform: {
        position: {
          x: 0,
          y: (panRim.frame.translation.y - panInside.frame.translation.y) / 2,
          z: 0,
        },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const stirRadius: number = panInside.width! / 4;
    return {
      performers: [
        person("cook", cook.body, 0, 0, 0, [
          act("pickUp", {
            prop: "spoon",
            handle: "grip",
            hand: "right",
            lift: 0.08,
            reach: 0.45,
            gripClosed: 0.12,
            liftOff: 0.2,
            lifted: 0.35,
            carry: SceneBuild.carryTarget("right"),
            use: { tip: "face", line: "square" },
          }),
          act("useTool", {
            prop: "spoon",
            side: "right",
            on: stirCentre,
            count: 2,
            cycleSeconds: 0.7,
            approach: 0.45,
            recover: 0.45,
            stroke: {
              type: "trace",
              path: {
                type: "circle",
                radius: stirRadius,
                turns: 1,
                start: "near",
                opening: { type: "site", entity: "pan", site: "rim" },
              },
            },
          }),
        act("putDown", {
          type: "world",
          prop: "spoon",
          hand: "right",
          to: top.at(right - 0.25, 0.0625, 0.017),
          rotation: SPOON_TRANSVERSE,
          carry: 0.45,
          releaseSeconds: 0.2,
          release: 0.35,
          setback: 0.05,
          retreat: 0.05,
        }),
        act("wipe", {
          hand: "left",
          on: top.target(0.1 - right, 0.0675),
          count: 1,
          radius: 0.09,
          speed: 0.45,
          approachSeconds: 0.45,
          recoverSeconds: 0.45,
        }),
        act("stand", { hold: 0.3 }),
      ]),
    ],
    objects: [
      counter,
      pan,
      top.lay({ subject: "tray", producer: "createTray", kind: "tray", params: { mass: 0.4, wall: 0.004 }, fixed: true }, right - 0.25, 0.1375),
      top.lay({
        subject: "spoon", producer: "createTool", kind: "spoon",
        params: { length: 0.15, bowl: 0.04, gripDiameter: 0.01, mass: 0.04 },
        rotation: SPOON_TRANSVERSE,
      }, right - 0.1, 0.0375, 0.005),
    ],
  };
  },
);

export const SCENES_HOUSEHOLD: readonly IScene[] = [
  KITCHEN_PREP_AND_CLEAR,
  staged(
    {
      id: "load-the-washer",
      title: "Load the washer",
      summary:
        "A folded cloth goes from a basket through the open washer door and stays in the drum after the door closes.",
      setting: "everyday",
      roles: { resident: "resident" },
      needs: [],
    },
    "load-the-washer",
    { resident: "f1" },
    ({ resident }, compiler) => {
      const stand = SceneBuild.before(fixture("stand", "createTable", "counter", 0, 0, 0, 0, { length: 1.8, mass: 65 }),
        { x: -0.26, z: -0.065, yaw: 0, measure: resident.measure }, { gap: SceneBuild.STEP_BACK, left: 0.22 }, compiler);
      const top = prepareTabletop(stand, compiler);
      return {
        performers: [
          // Stand between the laundry basket and the shut handle. The left
          // forearm can open the door without crossing the chest, and the right
          // hand takes the bundle on its own side before stepping to the drum.
          person("resident", resident.body, -0.26, -0.065, 0, [
            washerDoor("left", WASHER_SWING),
            act("pickUp", {
              prop: "cloth",
              handle: "grip",
              hand: "right",
              lift: 0.29,
              reach: 0.45,
              gripClosed: 0.12,
              liftOff: 0.25,
              lifted: 0.35,
              carry: SceneBuild.carryTarget("right"),
            }),
            // Far enough back that the cloth's crossing to the port clears every
            // stock body's chest; a shorter arm stoops to the drum floor.
            act("walk", {
              to: to(0.02, -0.08),
              facing: { type: "yaw", yaw: 0 },
              pace: AutoMovieMotionHumanPace.SLOW,
            }),
            act("stand", { hold: 0.2 }),
            // An unhurried resident: about half a second into the drum, a moment
            // to let the cloth go, and as long out again.
            act("loadLaundry", {
              bundle: "cloth",
              side: "right",
              baseSite: "face",
              receiving: { type: "site", entity: "washer", site: "drumSeat" },
              setback: 0.12,
              retreat: 0.12,
              approachSeconds: 0.55,
              dwellSeconds: 0.2,
              retractSeconds: 0.55,
            }),
            act("walk", {
              to: to(0.12, -0.13),
              facing: { type: "yaw", yaw: 0 },
              pace: AutoMovieMotionHumanPace.SLOW,
            }),
            act("stand", { hold: 0.2 }),
            washerDoor("right", -WASHER_SWING),
            act("stand", { hold: 0.3 }),
          ]),
        ],
        objects: [
          stand,
          top.lay({ subject: "washer", producer: "createAppliance", kind: "washingMachine", yaw: 180, fixed: true }, 0.04, 0.5275),
          top.lay({
            subject: "basket", producer: "createTray", kind: "basket", yaw: 90, seed: 1, fixed: true,
            params: { mass: 0.8, wall: 0.006, grip: 0.02, clearance: 0.06 },
          }, -0.5, 0.1375),
          top.lay({ subject: "cloth", producer: "createCleaning", kind: "cloth", yaw: 90 }, -0.495, 0.0375, 0.012),
        ],
      };
    },
  ),
  scene(
    {
      id: "mop-the-floor",
      title: "Mop the floor",
      summary: "A resident takes the mop in both hands, pushes its head across the floor and draws it back, the second time half a step farther.",
      setting: "everyday",
      roles: { resident: "resident" },
    },
    shows("resident", "f-average", {}, ["housework-mop-way"]),
  ),
];
