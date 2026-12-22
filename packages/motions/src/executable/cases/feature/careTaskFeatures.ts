import { AutoMovieMotionHumanEveryday as Everyday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanTasks as Tasks } from "../../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

const { ONE, FACING, prop } = socialActCase;

const casualty = prop("casualty", { x: 0, y: 0.2, z: 0.35 }, {
  sternum: { x: 0, y: 0, z: 0 }, shoulderLeft: { x: 0.2, y: 0, z: -0.1 },
  face: { x: 0, y: 0, z: -0.35 }, forehead: { x: 0, y: 0.02, z: -0.4 },
  chin: { x: 0, y: 0.02, z: -0.3 },
});

const kneeling = () => Everyday.kneel({
  kind: "both", knee: "right", step: 0.5, lower: 0.5, settle: 0.5, hold: 0.3,
  rise: false, posture: {},
});

/** Care given by hand: chest compressions with the check and airway. */
export function careTaskFeatures(): readonly IMotionFeatureCase[] {
  return [
    socialActCase({
      name: "care-cpr", performers: ONE, props: [casualty],
      order: ["tap", "pressing", "pressed", "tilt"],
      tracks: [["a", "act", () => Tasks.cprCompressionsAndRescue({
        ...Tasks.CPR, casualty: "casualty", approachSeconds: 0.6,
        checkResponsiveness: { seconds: 1 }, airwayTiltAfter: { seconds: 1.5 },
      }), kneeling()]],
    }),
    socialActCase({
      name: "care-hold-infant", performers: ONE, order: ["held", "relax"],
      props: [prop("infant", { x: 0.2, y: 1.1, z: 0.25 }, { back: { x: 0, y: 0.1, z: 0 } })],
      tracks: [["a", "act", () => Tasks.holdInfant({
        prop: "infant", hand: "left", approachSeconds: 0.7, holdSeconds: 2,
        support: { side: "right", site: "back" },
      })]],
    }),
    socialActCase({
      name: "care-furniture-move", performers: FACING, order: ["carried", "arrived", "set"],
      props: [prop("table", { x: 0, y: 0.4, z: 0.28 }, {
        a1: { x: 0.25, y: 0, z: -0.15 }, a2: { x: -0.25, y: 0, z: -0.15 },
        b1: { x: -0.25, y: 0, z: 0.15 }, b2: { x: 0.25, y: 0, z: 0.15 },
      })],
      tracks: [["a", "act", () => move(0)], ["b", "act", () => move(0.55)]],
    }),
  ];
}

const pose = (x: number, y: number, z: number) => ({
  position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 },
});

function move(z: number) {
  return Tasks.twoPersonFurnitureMove({
    prop: "table",
    frame: { type: "world", transform: pose(0, 0, 0) },
    holders: [
      { subject: "a", side: "left", site: "a1" }, { subject: "a", side: "right", site: "a2" },
      { subject: "b", side: "left", site: "b1" }, { subject: "b", side: "right", site: "b2" },
    ],
    rest: pose(0, 0.4, 0.28), lifted: pose(0, 0.75, 0.28),
    arrived: pose(1, 0.75, 0.28), destination: pose(1, 0.4, 0.28),
    route: { target: { type: "world", transform: pose(1, 0, z) } },
    liftSeconds: 1.2, setDownSeconds: 1.2,
  });
}
