import type { IScene } from "../structures/IScene";
import { StageBuild } from "./StageBuild";

const { scene, shows }: typeof StageBuild = StageBuild;

/** Line-ups of a warm-up, a dance, a court, a gymnastics floor and a pool. */
export const SCENES_SPORT: readonly IScene[] = [
  scene(
    {
      id: "warm-up",
      title: "Park warm-up",
      summary: "Four people warm up: jogging, squats and lunges, jumping jacks, stretches and high knees.",
      setting: "sport",
      roles: { jo: "jogger", kim: "squats", lou: "jumping jacks", mo: "stretches" },
      featured: 3,
    },
    [
      ...shows("jo", "m-tall-light", { x: -3, z: -1.5 }, ["gait-run-jog", "exercise-butt-kicks-right", "exercise-high-knees-right"]),
      ...shows("kim", "f-average", { x: -1, z: 1.5, yaw: 180 }, ["exercise-squat-half", "exercise-lunge-alternate"]),
      ...shows("lou", "m-average", { x: 1, z: 1.5, yaw: 180 }, ["exercise-jumping-jack", "exercise-high-knees-left", "exercise-jumping-jack"]),
      ...shows("mo", "f-short", { x: 3, z: 1.5, yaw: 180 }, ["drill-quadStretch-left", "drill-quadStretch-right", "exercise-high-knees-right"]),
    ],
  ),
  scene(
    {
      id: "dance-circle",
      title: "Dance circle",
      summary: "Three dancers in a circle bounce, sway and step-touch in turn, and each comes to the box step.",
      setting: "sport",
      roles: { ny: "dancer", ol: "dancer", pia: "dancer" },
      featured: 4,
    },
    [
      ...shows("ny", "f-average", {}, ["exercise-dance-bounce", "exercise-dance-sway", "exercise-dance-step-touch", "exercise-dance-box-step"]),
      ...shows("ol", "m-average", { x: 1.2, z: 2, yaw: 240 }, ["exercise-dance-sway", "exercise-dance-step-touch", "exercise-dance-bounce", "exercise-dance-box-step"]),
      ...shows("pia", "f-tall-light", { x: -1.2, z: 2, yaw: 120 }, ["exercise-dance-step-touch", "exercise-dance-bounce", "exercise-dance-sway", "exercise-dance-box-step"]),
    ],
  ),
  scene(
    {
      id: "court-drills",
      title: "Court drills",
      summary: "Four players drill side by side: dribbles, sets and digs, fielding and tennis footwork.",
      setting: "sport",
      roles: { quin: "basketball and football", rae: "volleyball", sol: "baseball", tam: "tennis and athletics" },
      view: "front",
    },
    [
      ...shows("quin", "m-tall", { x: -3 }, ["sport-ball-dribble", "sport-ball-throwIn", "sport-ball-dribble", "sport-ball-throwIn"]),
      ...shows("rae", "f-average", { x: -1 }, ["sport-ball-set", "sport-ball-dig", "sport-ball-set", "sport-ball-dig"]),
      ...shows("sol", "m-average", { x: 1 }, ["sport-baseball-catcherCrouch", "sport-baseball-groundBall"]),
      ...shows("tam", "f-lean-muscular", { x: 3 }, ["sport-racket-readyPosition", "sport-racket-splitStep", "sport-sprint-start"]),
    ],
  ),
  scene(
    {
      id: "gymnastics-floor",
      title: "Gymnastics floor",
      summary: "Two gymnasts work the floor with holds, rolls, a cartwheel, a kneel and a crawl.",
      setting: "sport",
      roles: { uma: "gymnast", vic: "gymnast" },
      view: "side",
    },
    [
      ...shows("uma", "f-small", { x: -1.5 }, ["gymnastics-handstand", "tumbling-cartwheel-right-f-small", "floor-forward-roll", "kneel-both"]),
      ...shows("vic", "m-average", { x: 1.5 }, ["floor-forward-roll", "floor-backward-roll", "gymnastics-handstand", "floor-crawl"]),
    ],
  ),
  scene(
    {
      id: "pool",
      title: "Pool lanes",
      summary: "Two swimmers switch strokes: crawl to treading water, and breaststroke under water to crawl.",
      setting: "sport",
      roles: { wil: "swimmer", xia: "swimmer" },
    },
    [
      ...shows("wil", "m-tall", { x: -1.4 }, ["swim-frontCrawl", "swim-treadWater", "swim-butterfly"]),
      ...shows("xia", "f-average", { x: 1.4 }, ["swim-treadWater", "swim-immersed-breaststroke", "swim-frontCrawl"]),
    ],
  ),
];
