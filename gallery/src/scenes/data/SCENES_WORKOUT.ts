import type { IScene } from "../structures/IScene";
import { StageBuild } from "./StageBuild";

const { scene, shows }: typeof StageBuild = StageBuild;

/** The gym by its stations: free weights, barbells, legs, the mat, the bar, machines, a sled and a cool-down. */
export const SCENES_WORKOUT: readonly IScene[] = [
  scene(
    {
      id: "dumbbell-corner",
      title: "Dumbbell corner",
      summary: "Three people work with dumbbells: curls and extensions, raises, shrugs and rows.",
      setting: "gym",
      roles: { ann: "member", bud: "member", cid: "member" },
    },
    [
      ...shows("ann", "f-average", { x: -2 }, ["exercise-pair-curl", "face-fan-self", "exercise-load-tricepsExtension"]),
      ...shows("bud", "m-average", {}, ["exercise-pair-lateralRaise", "self-stretch", "exercise-load-frontRaise"]),
      ...shows("cid", "m-tall-heavy", { x: 2 }, ["exercise-pair-shrug", "exercise-load-bentOverRow", "self-neck-roll"]),
    ],
  ),
  scene(
    {
      id: "barbell-platform",
      title: "Barbell platform",
      summary: "Four lifters run squats, hinges, a clean and a snatch, and presses.",
      setting: "gym",
      roles: { dax: "lifter", eva: "lifter", fox: "lifter", gia: "lifter" },
    },
    [
      ...shows("dax", "m-muscular", { x: -3.6 }, ["exercise-bar-frontSquat", "exercise-bell-gobletSquat"]),
      ...shows("eva", "f-lean-muscular", { x: -1.2 }, ["exercise-bar-romanianDeadlift", "exercise-bar-goodMorning"]),
      ...shows("fox", "m-average", { x: 1.2 }, ["exercise-bar-powerClean", "self-stretch", "exercise-bar-snatch", "self-fist-pump"]),
      ...shows("gia", "f-tall", { x: 3.6 }, ["exercise-bar-overheadPress", "bench-press"]),
    ],
  ),
  scene(
    {
      id: "leg-day",
      title: "Leg day",
      summary: "Four people train legs: squats, a wall sit, step-ups, a box jump, hip thrusts and lunges.",
      setting: "gym",
      roles: { hap: "member", ike: "member", jem: "member", kai: "member" },
    },
    [
      ...shows("hap", "m-average", { x: -3 }, ["exercise-split-squat", "exercise-wall-sit", "drill-quadStretch-right"]),
      ...shows("ike", "f-short", { x: -1 }, ["exercise-row-calfRaise", "exercise-squat-parallel"]),
      ...shows("jem", "m-long-legged", { x: 1 }, ["step-up-right", "exercise-high-knees-right", "plyometric-box-jump-right"]),
      ...shows("kai", "f-average", { x: 3 }, ["bench-hip-thrust", "exercise-lunge-right"]),
    ],
  ),
  scene(
    {
      id: "push-up-ladder",
      title: "Body-weight circuit",
      summary: "Four people train with body weight: push-up variations, a plank, burpees and high knees.",
      setting: "gym",
      roles: { lia: "member", mo: "member", nat: "member", oz: "member" },
    },
    [
      ...shows("lia", "f-lean-muscular", { x: -3 }, ["mat-push-up-standard", "mat-push-up-wide"]),
      ...shows("mo", "m-average", { x: -1 }, ["mat-push-up-incline", "mat-push-up-decline", "drill-shoulderStretch-right"]),
      ...shows("nat", "f-average", { x: 1 }, ["mat-push-up-pike", "mat-plank", "self-neck-roll"]),
      ...shows("oz", "m-tall", { x: 3 }, ["exercise-high-knees-right", "floor-burpee", "rest-hands-on-hips-exasperated", "exercise-high-knees-left"]),
    ],
  ),
  scene(
    {
      id: "mat-work",
      title: "Mat work",
      summary: "Three people work the floor: sit-ups, crunches and twists, a bear crawl and an inchworm.",
      setting: "gym",
      roles: { pam: "member", quin: "member", rio: "member" },
    },
    [
      ...shows("pam", "f-average", { x: -2 }, ["mat-sitUp", "mat-lyingLegRaise"]),
      ...shows("quin", "m-average", {}, ["mat-bicycleCrunch", "mat-russianTwist"]),
      ...shows("rio", "m-long-armed", { x: 2, z: -1 }, ["floor-inchworm", "floor-bear-crawl"]),
    ],
  ),
  scene(
    {
      id: "bar-work",
      title: "Bar work",
      summary: "Two people at the pull-up bars: a dead hang and chin-ups, hanging knee raises and swings.",
      setting: "gym",
      roles: { sol: "member", tai: "member" },
    },
    [
      ...shows("sol", "m-lean-muscular", { x: -1.2 }, ["apparatus-dead-hang", "bar-pull-up-underhand", "self-stretch"]),
      ...shows("tai", "f-lean-muscular", { x: 1.2 }, ["bar-hanging-knee-raise", "apparatus-swing-20"]),
    ],
  ),
  scene(
    {
      id: "cardio-corner",
      title: "Cardio corner",
      summary: "Four people warm up: rowing and cycling, skipping rope, dance steps and strides.",
      setting: "gym",
      roles: { uli: "member", val: "member", wil: "member", xen: "member" },
    },
    [
      ...shows("uli", "m-average", { x: -3.6 }, ["machine-rowing", "machine-cycling"]),
      ...shows("val", "f-short-light", { x: -1.2 }, ["machine-jump-rope", "exercise-high-knees-right", "machine-jump-rope"]),
      ...shows("wil", "f-average", { x: 1.2 }, ["exercise-dance-step-touch", "exercise-dance-box-step", "exercise-dance-step-touch"]),
      ...shows("xen", "m-tall-light", { x: 3.6, z: -3 }, ["gait-run-run", "exercise-butt-kicks-right", "conditioning-a-skip-right"]),
    ],
  ),
  scene(
    {
      id: "sled-and-carry",
      title: "Sled and carry",
      summary: "One athlete pushes a heavy load up the lane; another carries a load that hangs from the hands.",
      setting: "gym",
      roles: { yul: "athlete", zed: "athlete" },
      view: "side",
    },
    [
      ...shows("yul", "m-muscular", { x: -1, z: -2.2 }, ["push-pull-heavy", "self-stretch", "rest-hands-on-hips-exasperated"]),
      ...shows("zed", "f-tall", { x: 1, z: -2 }, ["carry-walk-with-load-hung", "self-stretch"]),
    ],
  ),
  scene(
    {
      id: "farmers-carry",
      title: "Farmer's carry",
      summary: "An athlete carries a weight in each hand down the lane, the arms hanging still.",
      setting: "gym",
      roles: { ari: "athlete" },
      view: "side",
    },
    shows("ari", "f-average", { z: -2 }, ["loaded-farmers-carry-5"]),
  ),
  scene(
    {
      id: "cool-down",
      title: "Cool-down",
      summary: "Four people cool down with yoga poses, a sun salutation and seated and standing stretches.",
      setting: "gym",
      roles: { ama: "member", bex: "member", cas: "member", dov: "member" },
    },
    [
      ...shows("ama", "f-average", { x: -4 }, ["crouch-full", "kneel-sitBack", "floor-lie-supine"]),
      ...shows("bex", "m-average", { x: -1.4 }, ["mat-sun-salutation", "stretch-triangle"]),
      ...shows("cas", "f-long-legged", { x: 1.4 }, ["drill-quadStretch-right", "drill-neckStretch-right", "exercise-row-chestStretch", "exercise-lunge-twist"]),
      ...shows("dov", "m-tall", { x: 4 }, ["floor-sit-on-floor", "floor-stretch-seated-fold", "floor-stretch-hurdler-right"]),
    ],
  ),
  scene(
    {
      id: "partner-stretch",
      title: "Partner stretch",
      summary: "A hamstring stretch with a partner: one lies on the back with the right leg raised straight, and the partner holds the raised calf.",
      setting: "gym",
      roles: { fly: "stretched" },
    },
    shows("fly", "m-average", {}, ["floor-stretch-pnf-hamstring-right"]),
  ),
];
