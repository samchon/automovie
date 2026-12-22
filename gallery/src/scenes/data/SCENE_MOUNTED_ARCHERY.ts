import { GALLERY_GAITS } from "./GALLERY_ANIMALS";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionFrameTargetAimed } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, object, person, scene, seat }: typeof SceneBuild = SceneBuild;

/** Aim line from the drawing eye to the archery butt broadside of the rider's canter track. */
const AIM_LINE: IAutoMovieMotionFrameTargetAimed = {
  type: "aimed",
  at: { type: "link", link: "rightEye" },
  toward: {
    type: "world",
    transform: { position: { x: 24, y: 1.5, z: 12 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  },
  // Aimed frames align +Z with the roll guide's +Z; rotate -90 deg about +X so +Z points world up (+Y).
  roll: {
    type: "world",
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
    },
  },
};

/** Horse canter route starting once the rider is seated in the saddle. */
const CANTER_ROUTE: NonNullable<IPlaygroundComposition.IObject["trajectory"]> = {
  at: [{ of: "ma-mount", event: "end" }],
  cruise: 1.8,
  acceleration: 1.2,
  deceleration: 1.2,
  legs: [{ kind: "straight", length: 24 }],
};

/**
 * Mounted archery: a rider takes up a horse bow, mounts into the saddle and
 * canters past a target while drawing an arrow from a hip quiver, nocking,
 * drawing the bow and loosing on the move.
 */
export const SCENE_MOUNTED_ARCHERY: IScene = scene(
  {
    id: "mounted-archery",
    title: "Mounted archery",
    summary:
      "A rider at a canter takes an arrow from the quiver, nocks, draws and looses; the arrow flies and strikes a target.",
    setting: "ride",
    roles: { archer: "mounted archer" },
    needs: [],
    view: "three-quarter",
    // The saddle's 0.675 m stirrup leathers are fitted to the 1.70 m f1 rider.
    bodySwap: false,
  },
  "mounted-archery",
  [
    person("archer", "f1", 0.6, -0.2, 0, [
      act("pickUp", { prop: "bow", handle: "grip", hand: "left", lift: 0, reach: 0.4 }),
      act(
        "sitCarried",
        { seat: seat("horse"), descent: 0.6, forward: 0.4, settle: 0.4, hold: 0.5 },
        { anchor: "ma-mount" },
      ),
      act(
        "rideSeated",
        { on: "horse", duration: 10.5, posture: "astride", share: 0 },
        {
          over: [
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
  ],
  [
    {
      ...SceneBuild.horse("horse", 0, 0, 0, {
        seatSize: 0.4572,
        stirrupDrop: 0.675,
      }),
      gait: GALLERY_GAITS.equine,
      trajectory: CANTER_ROUTE,
    },
    object("bow", "createBow", "horseBow", 0.82, 0.14, 0, 0.86, {
      model: "warrior",
      depth: 0.025,
      nockHeight: 0.012,
      riserLength: 0.25,
    }),
    {
      ...object("quiver", "createStageQuiver", undefined, 0, 0, 0, 0, {
        length: 0.5,
        diameter: 0.09,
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
          position: { x: -0.22, y: -0.08, z: 0.08 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    },
    { ...object("target", "createPell", undefined, 24, 12, -90, 0, { height: 1.83, diameter: 0.2, mass: 43 }), fixed: true },
  ],
);
