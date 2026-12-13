import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, object, person, scene, seat }: typeof SceneBuild = SceneBuild;

/** Target point at the archery butt broadside of the rider's canter track, world metres. */
const TARGET_POINT: SceneBuild.PointTarget = {
  kind: "point",
  at: { x: 24, y: 1.5, z: 12 },
  frame: "world",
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
      act("pickUp", { prop: "bow", handle: "grip", hand: "left", lift: 0 }),
      act("sitCarried", { seat: seat("horse") }, { anchor: "ma-mount" }),
      act(
        "rideSeated",
        { on: "horse", duration: 10.5 },
        {
          over: [
            act("quiverDraw", {
              arrow: "arrow",
              quiver: "quiver",
              hand: "right",
              lift: 0.12,
            }),
            act("nock", {
              bow: "bow",
              arrow: "arrow",
              hand: "right",
              duration: 0.4,
              hold: 0.15,
            }),
            act("drawBow", {
              bow: "bow",
              hand: "right",
              target: TARGET_POINT,
              draw: 0.9,
              hold: 0.4,
            }),
            act("loose", {
              bow: "bow",
              arrow: "arrow",
              hand: "right",
              speed: 52,
              target: TARGET_POINT,
              delay: 0.1,
              followThrough: 0.35,
            }),
          ],
        },
      ),
    ]),
  ],
  [
    {
      ...object("horse", "createHorse", undefined, 0, 0, 0, 0, {
        seat: "18in",
        stirrupDrop: 0.675,
      }),
      trajectory: CANTER_ROUTE,
    },
    object("bow", "createBow", "horseBow", 0.82, 0.14, 0, 0.86, { model: "warrior" }),
    {
      ...object("quiver", "createStageQuiver", undefined, 0, 0, 0),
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
    { ...object("target", "createPell", undefined, 24, 12, -90), fixed: true },
  ],
);
