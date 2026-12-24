import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { SCENE_GESTURES } from "./SCENE_GESTURES";
import { preparePlacedObject } from "./preparePlacedObject";

const { act, object, person, scene, seat, to }: typeof SceneBuild = SceneBuild;

/** Short takes that show how separate actions share a performance. */
export const GALLERY_MOTION_EXAMPLES: readonly IScene[] = [
  SceneBuild.lazyScene(
    {
      id: "collect-and-shoot",
      title: "Collect and shoot",
      summary:
        "A player walks to the ball, gathers it and shoots from a settled stance.",
      setting: "sport",
      roles: { nia: "player" },
      needs: [],
      view: "side",
    },
    (compiler, about) => {
      const hoop: IPlaygroundComposition.IObject = {
        ...object("hoop", "createBasketballHoop", undefined, 0, -0.85, 0, 0, {
          ring: 0.45,
          thickness: 0.013,
          mass: 40,
        }),
        fixed: true,
      };
      const ring: IAutoMovieVector3 = preparePlacedObject(hoop, compiler).at()("rimOpening").position;
      return scene(about, "collect-and-shoot",
    [
      person("nia", "f2", 0, 3.25, 180, [
        act("walk", { to: to(0, 2.2), face: 180 }),
        act("pickUp", { prop: "ball", handle: "grip", hand: "right", lift: 0.15, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("stand", { hold: 0.4 }),
        act("setShot", { prop: "ball", at: ring, flightDuration: 1.1 }),
        act("stand", { hold: 0.6 }),
      ]),
    ],
    [
      object("ball", "createSphericalBall", "basketball", 0, 1.72),
      hoop,
    ]);
    },
  ),
  scene(
    {
      id: "waiting-room",
      title: "Waiting room",
      summary:
        "A visitor sits, checks the time, shifts across the seat and stands to leave.",
      setting: "everyday",
      roles: { sol: "visitor" },
      needs: [],
    },
    "waiting-room",
    [
      person("sol", "m2", 0, 0.3, 0, [
        act("everydaySit", {
          seat: seat("chair"),
          descent: 0.55,
          forward: 0.35,
          settle: 0.4,
          hold: 0.7,
        }),
        act("checkWatch", SCENE_GESTURES.watch),
        // A short shift to the left on the authored slide, then a rise
        // on the seated transitions' own cue seconds.
        act("shift", { by: 0.08, side: "left", seatOff: 0.16, seatContact: 0.71, seconds: 0.9 }),
        act("rise", { seatOff: 0.9, standing: 2.15, seconds: 2.5 }),
        act("walk", { to: to(0.2, 1.55) }),
      ]),
    ],
    [{ ...object("chair", "createSeat", "office", 0, 0, 0, 0, { mass: 14, seatWidth: 0.48 }), fixed: true }],
  ),
  scene(
    {
      id: "floor-circuit",
      title: "Floor circuit",
      summary:
        "One athlete holds a plank after a push-up while another returns to standing.",
      setting: "gym",
      roles: { ana: "athlete", bo: "athlete" },
      needs: [],
      view: "three-quarter",
    },
    "floor-circuit",
    [
      person("ana", "f1", -0.7, 0, 0, [
        act("pushUp", {
          variant: "standard",
          lead: "right",
          palms: 0.5,
          stepBack: 0.5,
          plank: 0.4,
          footLift: 0.08,
          count: 1,
          lower: 0.7,
          press: 0.7,
          elbow: 90,
          exit: { stepIn: 0.4, crouch: 0.4, stand: 0.5 },
        }),
        act("plank", {
          lead: "right",
          palms: 0.3,
          stepBack: 0.3,
          plank: 0.3,
          footLift: 0.08,
          hold: 1,
        }),
      ]),
      person("bo", "m2", 0.7, 0, 0, [
        // Two squats, unloaded: the back squat with no bar named.
        act("workout", {
          kind: "backSquat",
          count: 2,
          tempo: { eccentricDuration: 1.0, bottomPauseDuration: 0.2, concentricDuration: 0.9 },
          pause: 0.2,
          effort: {
            pitch: 12,
            joints: {
              leftUpperLeg: { flexion: 95 },
              rightUpperLeg: { flexion: 95 },
              leftLowerLeg: { flexion: 105 },
              rightLowerLeg: { flexion: 105 },
            },
          },
          rest: "entered",
        }),
        act("crouch", {
          depth: { type: "knee", degrees: 70 },
          pitch: 18,
          descend: 0.45,
          hold: 0.35,
          ascend: 0.45,
        }),
        act("stand", { hold: 0.5 }),
      ]),
    ],
  ),
];
