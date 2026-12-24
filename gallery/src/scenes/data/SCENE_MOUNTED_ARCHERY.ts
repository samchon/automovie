import { GALLERY_GAITS } from "../../playground/data/GALLERY_GAITS";
import type { IAutoMovieMotionFrameTargetAimed } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { sceneFrame } from "./sceneFrame";

const { act, object, person, staged }: typeof SceneBuild = SceneBuild;

/** How far along the track the butt stands, in metres: abreast of the rider about when the arrow leaves. */
const BUTT: number = 15;

/** Aim line from the drawing eye to the archery butt broadside of the rider's canter track. */
const AIM_LINE: IAutoMovieMotionFrameTargetAimed = {
  type: "aimed",
  at: { type: "link", link: "rightEye" },
  toward: {
    type: "offset",
    // Down the post from its upper end.
    of: { type: "site", entity: "target", site: "top" },
    axes: "world",
    transform: { position: { x: 0, y: -0.33, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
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

/** Horse canter route starting once the seated rider holds the bow. */
const CANTER_ROUTE: NonNullable<IPlaygroundComposition.IObject["trajectory"]> = {
  at: [{ of: "ma-bow", event: "end" }],
  cruise: 6,
  acceleration: 2.5,
  deceleration: 2.5,
  legs: [{ kind: "straight", length: 42 }],
};

/**
 * Mounted archery: a rider in the saddle takes the horse bow from the hip and
 * canters past a target while drawing an arrow from a hip quiver, nocking,
 * drawing the bow and loosing on the move.
 */
export const SCENE_MOUNTED_ARCHERY: IScene = staged(
  {
    id: "mounted-archery",
    title: "Mounted archery",
    summary:
      "A rider at a canter takes an arrow from the quiver, nocks, draws and looses; the arrow flies and strikes a target.",
    setting: "ride",
    roles: { archer: "mounted archer" },
    needs: [],
    view: "three-quarter",
  },
  "mounted-archery",
  { archer: "f1" },
  ({ archer }) => ({ performers: [
    person("archer", archer.body, 0, 0, 0, [
      act(
        "rideSeated",
        {
          on: "horse",
          seat: "seat",
          feet: { left: "leftStirrup", right: "rightStirrup" },
          duration: 10.5,
          posture: "astride",
          share: 0,
        },
        {
          over: [
            act(
              "quiverDraw",
              {
                arrow: "bow",
                hand: "left",
                site: "grip",
                lift: 0,
                reach: 0.4,
                gripClosed: 0.12,
              },
              { anchor: "ma-bow" },
            ),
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
  ], objects: [
    {
      ...SceneBuild.stock("horse", "saddledHorse", 0, 0, 0, {
        seatSize: 0.4572,
        stirrupDrop: SceneBuild.stirrupDrop(archer.measure),
      }),
      gait: GALLERY_GAITS.equine,
      trajectory: CANTER_ROUTE,
    },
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
          // Upright behind the left thigh, clear of the horse's barrel.
          position: { x: 0.38, y: 0.1, z: -0.05 },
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
          // Behind the right thigh, clear of the horse's barrel.
          position: { x: -0.38, y: -0.35, z: -0.05 },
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
          position: { x: -0.38, y: 0.433, z: -0.05 },
          rotation: { x: 1, y: 0, z: 0, w: 0 },
        },
      },
    },
    { ...object("target", "createPell", undefined, 24, BUTT, -90, 0, { height: 1.83, diameter: 0.2, mass: 43 }), fixed: true },
  ] }),
);
