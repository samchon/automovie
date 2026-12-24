import { AutoMovieMotionHumanSocial } from "@automovie/motions";

import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { StageBuild } from "./StageBuild";

const { act, mutual, person, scene }: typeof SceneBuild = SceneBuild;

/** The everyday scenes of emblems, habits and resting poses, and of social mutual actions: hands that talk, care for the face, a photograph, sitting low without a seat, games of the hands and toasts. */
export const SCENES_GESTURES: readonly IScene[] = [
  StageBuild.scene(
    {
      id: "talking-hands",
      title: "Talking hands",
      summary: "Three friends across a room talk only in hand signs, from pleading to a wave to come over.",
      setting: "everyday",
      roles: { amy: "friend", bob: "friend", cat: "friend" },
    },
    [
      ...StageBuild.shows("amy", "f-average", { yaw: 30 }, ["gesture-plead-beg", "gesture-cross-fingers-hopeful", "touch-blown-kiss", "gesture-raise-classroom", "gesture-thumbs-up", "gesture-ok-sign", "gesture-beckon-headJerk"]),
      ...StageBuild.shows("bob", "m-average", { x: 1.8, z: 0.6, yaw: 270 }, ["gesture-thumbs-down", "co-speech-enumerate-extend-index-first", "co-speech-metaphoric-weigh", "gesture-ok-sign", "gesture-victory-chest-out"]),
      ...StageBuild.shows("cat", "m-tall", { x: 0.6, z: 1.8, yaw: 200 }, ["gesture-fist-pump", "hand-face-cover-mouth", "gesture-time-out", "gesture-stop-palm"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "powder-room",
      title: "Powder room",
      summary: "Two guests freshen up side by side: lipstick and cream, a nose blown and eyes rubbed.",
      setting: "everyday",
      roles: { dot: "guest", eli: "guest" },
    },
    [
      ...StageBuild.shows("dot", "f-tall-light", { x: -0.6 }, ["face-apply-lipstick", "head-gesture-shake-left", "face-apply-cream", "face-check-watch"]),
      ...StageBuild.shows("eli", "m-average", { x: 0.6 }, ["face-blow-nose", "face-rub-eyes", "face-rub-other-eye", "gesture-wave-friendly"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "snapshot",
      title: "Snapshot",
      summary: "A tourist photographs a friend twice as she poses, then waves her over to see the shot.",
      setting: "everyday",
      roles: { fay: "photographer", gil: "subject" },
    },
    [
      ...StageBuild.shows("fay", "m-average", {}, ["face-photograph", "head-gesture-shake-left", "face-photograph", "gesture-beckon-headJerk"]),
      ...StageBuild.shows("gil", "f-average", { z: 2.5, yaw: 180 }, ["gesture-cross-fingers-hopeful", "gesture-palms-up", "gesture-victory-chest-out", "gesture-thumbs-up"]),
      StageBuild.walks("gil", { gil: { person: "f-average", from: { z: 2.5, yaw: 180 }, to: [{ x: 0.5, z: 0.6 }] } }),
    ],
  ),
  StageBuild.scene(
    {
      id: "park-rest",
      title: "Resting in the park",
      summary: "Three walkers stop on the grass to kneel, sit and squat; she stays and the two men walk on.",
      setting: "everyday",
      roles: { hal: "walker", ida: "walker", jon: "walker" },
    },
    [
      StageBuild.walks("hal", { hal: { person: "m-average", from: { x: -1.2, z: -2 }, to: [{ x: -1.2 }] } }),
      ...StageBuild.shows("hal", "m-average", { x: -1.2 }, ["transition-kneel-briefly", "gesture-stretch-neckRoll", "head-gesture-nod"]),
      StageBuild.walks("hal", { hal: { person: "m-average", from: { x: -1.2 }, to: [{ x: -1.2, z: 2 }] } }),
      StageBuild.walks("ida", { ida: { person: "f-average", from: { z: 2.6 }, to: [{ z: 0.6 }] } }),
      ...StageBuild.shows("ida", "f-average", { z: 0.6, yaw: 180 }, ["gesture-wave-friendly", "head-gesture-nod", "floor-sit-sideways"]),
      StageBuild.walks("jon", { jon: { person: "m-tall", from: { x: 2.8, z: -1.7 }, to: [{ x: 1.8, yaw: 0 }] } }),
      ...StageBuild.shows("jon", "m-tall", { x: 1.8 }, ["crouch-full", "gesture-touch-face", "face-check-watch"]),
      StageBuild.walks("jon", { jon: { person: "m-tall", from: { x: 1.8 }, to: [{ x: 1.8, z: 2 }] } }),
    ],
  ),
  scene(
    {
      id: "schoolyard-games",
      title: "Schoolyard games",
      summary:
        "Two pairs at break, one game after the other: first one pair plays rock, paper, scissors on a shared count, then the other clasps hands for a thumb war.",
      setting: "everyday",
      roles: { kas: "player", lin: "player", mia: "player", ned: "player" },
      needs: [],
    },
    "schoolyard-games",
    [
      person("kas", "f1", -1, 0, 0, [act("stand", { hold: 0.5 })]),
      person("lin", "m1", -1, 0.8, 180, [act("stand", { hold: 0.5 })]),
      person("mia", "f2", 1, 0, 0, [act("stand", { hold: 0.5 })]),
      person("ned", "m2", 1, 0.95, 180, [act("stand", { hold: 0.5 })]),
    ],
    [],
    [
      mutual({
        name: "rockPaperScissors",
        cast: { one: "kas", other: "lin" },
        params: {
          ...AutoMovieMotionHumanSocial.ROUNDS.open,
          players: { one: { side: "right", sign: "scissors" }, other: { side: "right", sign: "paper" } },
        },
      }),
      mutual({
        name: "thumbWrestle",
        cast: { one: "mia", other: "ned" },
        params: {
          side: "right",
          approach: 0.4,
          hold: 1.6,
          withdraw: 0.35,
          width: 0.08,
          amplitude: 0.02,
          count: 3,
          pumpSeconds: 1.0,
        },
      }),
    ],
  ),
  StageBuild.scene(
    {
      id: "toasts",
      title: "Toasts",
      summary: "Four friends standing in a circle raise their fists as glasses: two clink first, then all four meet at one point.",
      setting: "everyday",
      roles: { ora: "host" },
    },
    StageBuild.shows("ora", "f-average", {}, ["social-toast-mimed", "social-toast-of-four-at"]),
  ),
  StageBuild.scene(
    {
      id: "wine-toast",
      title: "Wine toast",
      summary: "Four friends stand two by two and touch their wine glasses, one pair after the other.",
      setting: "everyday",
      roles: { val: "host", xio: "friend" },
    },
    [
      ...StageBuild.shows("val", "f-average", { x: -0.8 }, ["social-toast-glasses"]),
      ...StageBuild.shows("xio", "m-average", { x: 0.8 }, ["social-toast-glasses"], 1),
    ],
  ),
  StageBuild.scene(
    {
      id: "arm-wrestle",
      title: "Arm wrestle",
      summary: "A challenger rubs his hands and squares his shoulders, then sits down to the champion, who wins.",
      setting: "everyday",
      roles: { tad: "challenger" },
    },
    StageBuild.shows("tad", "m-average", {}, ["gesture-rub-hands-anticipation", "gesture-square-shoulders", "social-arm-wrestle-other-wins"]),
  ),
];
