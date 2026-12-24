import type { IScene } from "../structures/IScene";
import { StageBuild } from "./StageBuild";

const { scene, shows }: typeof StageBuild = StageBuild;

/** Classes and stations of a gym, each person of which shows staged cases at one place. */
export const SCENES_GYM: readonly IScene[] = [
  scene(
    {
      id: "gym-floor",
      title: "Gym floor",
      summary: "Six people lift weights side by side: squats, deadlifts, swings, pull-ups, dips and a carry.",
      setting: "gym",
      roles: { ada: "squat", bo: "deadlift", cy: "kettlebell", di: "pull-ups", ed: "dips", fe: "farmer's walk" },
      featured: 8,
    },
    [
      ...shows("ada", "m-muscular", { x: -5 }, ["exercise-bar-backSquat", "exercise-bar-overheadPress"]),
      ...shows("bo", "f-tall", { x: -3 }, ["exercise-bar-deadlift", "exercise-bar-romanianDeadlift"]),
      ...shows("cy", "m-average", { x: -1 }, ["exercise-bell-kettlebellSwing", "exercise-bell-gobletSquat", "exercise-bell-kettlebellSwing"]),
      ...shows("di", "f-lean-muscular", { x: 1 }, ["bar-pull-up-overhand", "bar-hanging-knee-raise"]),
      ...shows("ed", "m-tall-light", { x: 3 }, ["bar-dip", "bar-supported-knee-raise"]),
      ...shows("fe", "m-tall-heavy", { x: 5, z: -1 }, ["loaded-farmers-carry-5", "exercise-row-calfRaise"]),
    ],
  ),
  scene(
    {
      id: "yoga-class",
      title: "Yoga class",
      summary: "Four students follow a teacher through warrior one, warrior two, triangle and tree.",
      setting: "gym",
      roles: { tea: "teacher", s1: "student", s2: "student", s3: "student", s4: "student" },
    },
    [
      ...shows("tea", "f-average", { z: 3.2, yaw: 180 }, YOGA()),
      ...["m-average", "f-short", "m-tall", "f-long-legged"].flatMap((person, i) => shows(`s${i + 1}`, person, { x: 2 * i - 3 }, YOGA())),
    ],
  ),
  scene(
    {
      id: "core-class",
      title: "Core class",
      summary: "Four people chain two core moves each on the floor, from crunches to mountain climbers.",
      setting: "gym",
      roles: { gi: "member", ha: "member", io: "member", ju: "member" },
    },
    [
      ...shows("gi", "f-average", { x: -2.4 }, ["mat-crunch", "mat-bicycleCrunch"]),
      ...shows("ha", "m-average", { x: -0.8 }, ["mat-birdDog", "mat-plank"]),
      ...shows("io", "f-short-light", { x: 0.8 }, ["mat-russianTwist", "mat-side-plank-right"]),
      ...shows("ju", "m-muscular", { x: 2.4 }, ["mat-gluteBridge", "mat-mountainClimber"]),
    ],
  ),
  scene(
    {
      id: "stretching-circle",
      title: "Stretching circle",
      summary: "Four runners in a circle cool down, each through their own set of stretches.",
      setting: "gym",
      roles: { ka: "runner", lo: "runner", mi: "runner", no: "runner" },
    },
    [
      ...shows("ka", "f-lean-muscular", {}, ["drill-quadStretch-left", "drill-quadStretch-right", "stretch-calf", "exercise-row-legSwings-right"]),
      ...shows("lo", "m-tall-light", { x: 1.6, z: 1.6, yaw: 270 }, ["exercise-row-legSwings-right", "exercise-row-chestStretch", "drill-sideStretch-right", "exercise-row-tricepsStretch-right"]),
      ...shows("mi", "f-average", { z: 3.2, yaw: 180 }, ["drill-shoulderStretch-right", "drill-shoulderStretch-left", "exercise-row-armCircles", "drill-neckStretch-right"]),
      ...shows("no", "m-average", { x: -1.6, z: 1.6, yaw: 90 }, ["drill-sideStretch-right", "drill-sideStretch-left", "stretch-calf", "exercise-row-armCircles"]),
    ],
  ),
  scene(
    {
      id: "boxing-class",
      title: "Boxing class",
      summary: "A coach and three members strike at partners: jab, cross, lead hook, uppercut, a round kick and a front kick; then each goes on to jumping jacks and high knees.",
      setting: "gym",
      roles: { coa: "coach", m1: "member", m2: "member", m3: "member" },
    },
    [
      ...shows("coa", "m-muscular", { x: -3.3 }, ["strike-row-jab", "strike-row-cross", "strike-row-pushKick", "exercise-jumping-jack", "exercise-high-knees-right"]),
      ...shows("m1", "f-average", { x: -1.1 }, ["strike-row-jab", "strike-row-leadHook", "exercise-jumping-jack", "exercise-high-knees-left"]),
      ...shows("m2", "m-average", { x: 1.1 }, ["strike-row-cross", "strike-row-rearUppercut", "exercise-jumping-jack", "exercise-high-knees-right"]),
      ...shows("m3", "f-tall", { x: 3.3 }, ["strike-row-roundKick", "strike-guard", "exercise-jumping-jack", "exercise-high-knees-left"]),
    ],
  ),
];

/** The poses of the yoga class in their order. */
function YOGA(): readonly [string, ...string[]] {
  return ["ritual-warrior-one", "ritual-warrior-two", "stretch-triangle", "ritual-tree-shank"];
}
