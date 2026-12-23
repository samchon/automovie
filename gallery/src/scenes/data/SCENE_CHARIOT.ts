import { GALLERY_GAITS } from "../../playground/data/GALLERY_GAITS";
import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import type { IAutoMovieMotionFrameTargetAimed, IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../package/SceneArchetype";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { sceneFrame } from "./sceneFrame";

const { act, object, person, scene }: typeof SceneBuild = SceneBuild;

/** Steady chariot advance while the archer shoots from the moving deck. */
const TROT: number = 1.6;
const RUN: NonNullable<IPlaygroundComposition.IObject["trajectory"]> = {
  at: 0.5,
  startSpeed: 0,
  cruise: TROT,
  acceleration: 1.0,
  deceleration: 1.0,
  legs: [{ kind: "straight", length: 13 }],
};

/** Carter 161 chariot deck carrying both the driver and archer side by side. */
const CHARIOT: IPlaygroundComposition.IObject = {
  ...object("chariot", "createChariot", undefined, 0, -2, 0, 0, {
    model: "carter161",
    withersHeight: 1.6,
  }),
  trajectory: RUN,
};

/** Broadside aim line from the drawing eye to the target to the left of the chariot's advance. */
const AIM_LINE: IAutoMovieMotionFrameTargetAimed = {
  type: "aimed",
  at: { type: "link", link: "rightEye" },
  toward: {
    type: "world",
    transform: { position: { x: 8, y: 1.6, z: 6 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  },
  // Aimed frames align +Z with the roll guide's +Z; rotate -90 deg about +X so +Z points world up (+Y).
  roll: {
    type: "world",
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: sceneFrame.axisAngle({ x: 1, y: 0, z: 0 }, -90),
    },
  },
};

/** One harnessed wheel horse matching the pole head's height and route. */
function wheeler(subject: string, x: number, pole: IAutoMovieVector3): IPlaygroundComposition.IObject {
  const shoulder: number = AutoMovieArchetypeHorse.BODY.lengths.trunk * pole.y / 2;
  return {
    ...SceneBuild.harnessedHorse(subject, x, CHARIOT.z + pole.z - shoulder, 0, {
      withersHeight: pole.y,
    }),
    gait: GALLERY_GAITS.equine,
    trajectory: RUN,
  };
}

const CHARIOT_ABOUT: SceneBuild.IAbout = {
  id: "chariot",
  title: "Chariot archer",
  summary:
    "A charioteer drives two horses while an archer beside him draws and looses in the chariot's moving frame.",
  setting: "ride",
  roles: { archer: "chariot archer", driver: "charioteer" },
  needs: [],
  view: "three-quarter",
};

/**
 * Chariot archer: a charioteer drives two harnessed horses while an archer
 * beside him draws a horse bow and arrow, nocks, draws and looses in the
 * chariot's moving frame.
 */
export const SCENE_CHARIOT: IScene = SceneBuild.lazyScene(
  CHARIOT_ABOUT,
  (compiler) => {
    const model: SceneArchetype.Model = SceneArchetype.model(CHARIOT, undefined, compiler);
    const deck: IAutoMovieVector3 = model.affordance("floor").frame.translation;
    const pole: IAutoMovieVector3 = model.affordance("coupling").frame.translation;
    return scene(
      CHARIOT_ABOUT,
      "chariot",
      [
        {
          ...person("archer", "m1", 0.24, CHARIOT.z + deck.z - 0.1, 0, [
            act("ride", { carrier: CHARIOT.subject, deck: "floor", duration: 0.5, sway: 0 }),
            act(
              "ride",
              { carrier: CHARIOT.subject, duration: 7.2, sway: 0 },
              {
                over: [
                  act("quiverDraw", {
                    arrow: "bow",
                    hand: "left",
                    site: "grip",
                    lift: 0,
                    reach: 0.4,
                    gripClosed: 0.12,
                    liftOff: 0.35,
                    carry: SceneBuild.carryTarget("left"),
                  }),
                  act("quiverDraw", {
                    arrow: "arrow",
                    quiver: "quiver",
                    hand: "right",
                    lift: 0.12,
                    reach: 0.4,
                    gripClosed: 0.12,
                    liftOff: 0.35,
                  }),
                  act("nock", {
                    bow: "bow",
                    arrow: "arrow",
                    hand: "right",
                    duration: 0.4,
                    hold: 0.15,
                    release: 0.16,
                  }),
                  act("drawBow", {
                    bow: "bow",
                    hand: "right",
                    line: AIM_LINE,
                    raise: 0.5,
                    draw: 0.9,
                    hold: 0.4,
                    drawTravel: 0.35,
                  }),
                  act("loose", {
                    bow: "bow",
                    arrow: "arrow",
                    hand: "right",
                    speed: 52,
                    line: AIM_LINE,
                    delay: 0.1,
                    release: 0.08,
                    followThrough: 0.35,
                  }),
                ],
              },
            ),
          ]),
          y: deck.y,
        },
        {
          ...person("driver", "f1", -0.24, CHARIOT.z + deck.z - 0.1, 0, [
            act("ride", { carrier: CHARIOT.subject, deck: "floor", duration: 0.5, sway: 0 }),
            act("ride", { carrier: CHARIOT.subject, duration: 7.2, sway: 0 }),
          ]),
          y: deck.y,
        },
      ],
      [
        CHARIOT,
        wheeler("near", 0.6, pole),
        wheeler("off", -0.6, pole),
        {
          ...object("bow", "createBow", "horseBow", 0, 0, 0, 0, {
            model: "warrior",
            depth: 0.025,
            nockHeight: 0.012,
            riserLength: 0.25,
          }),
          worn: {
            subject: "archer",
            bone: "hips",
            offset: {
              position: { x: 0.22, y: 0.0, z: 0.28 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        },
        {
          ...object("quiver", "createStageQuiver", undefined, 0, 0, 0, 0, {
            length: 0.5,
            diameter: 0.09,
            wall: 0.003,
            slots: 12,
            mass: 0.65,
          }),
          worn: {
            subject: "archer",
            bone: "hips",
            offset: {
              position: { x: -0.22, y: -0.35, z: 0.08 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        },
        {
          ...object("arrow", "createArrow", undefined, 0, 0, 0, 0, {
            model: "westminster",
            length: 0.78,
            pinch: 0.03,
          }),
          worn: {
            subject: "archer",
            bone: "hips",
            offset: {
              // Point down on the quiver's floor: the nock stands the arrow's
              // 0.78 m above it, on a bottom one wall thick.
              position: { x: -0.22, y: 0.433, z: 0.08 },
              rotation: { x: 1, y: 0, z: 0, w: 0 },
            },
          },
        },
        { ...object("target", "createPell", undefined, 8, 6, -90, 0, { height: 1.83, diameter: 0.2, mass: 43 }), fixed: true },
      ],
    );
  },
);
