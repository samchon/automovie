import { AutoMovieArchetypeInfant, AutoMovieArchetypeTable } from "@automovie/archetypes";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanPlay,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanEveryday as Everyday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanTasks as Tasks } from "../../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { AutoMovieMotionHumanFloor } from "../../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingMeets } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { region, X } from "./workCase";

const { ONE, at, inHand, loose, withPartner, world } = socialActCase;

const LOCATION = here();

/** Care given by hand: chest compressions with the check and airway. */
export function careTaskFeatures(): readonly IMotionFeatureCase[] {
  return [
    // The casualty stands to the rescuer's left and lies back across their front, so
    // the chest comes to rest ahead of the kneeling rescuer.
    socialActCase({
      name: "care-cpr", performers: withPartner(1.15, 0.42, 90),
      order: ["tap", "pressing", "pressed", "tilt"],
      seen: [
        onCasualty("palmLeft", "shoulderLeft", actingDuring("tap", "tapped")), onCasualty("palmLeft", "sternum", actingAt("pressing", "pressed")),
        // The upper palm stays on the lower hand, and the breastbone's place goes in and out with every press.
        actingMeets("palmRight", "handBackLeft", actingDuring("pressing", "pressed")),
        { type: "touches", a: region("palmLeft"), b: { type: "region", region: "sternum", subject: "b" }, count: Tasks.CPR.compressions.count, within: 0.02, during: actingDuring("pressing", "pressed") },
        onCasualty("palmLeft", "forehead", actingAt("tilt")), onCasualty("palmRight", "chin", actingAt("tilt")),
      ],
      opening: [],
      tracks: [["a", "act", () => Tasks.cprCompressionsAndRescue({
        ...Tasks.CPR, casualty: "b", approachSeconds: 0.6, withdrawSeconds: 0.6,
        checkResponsiveness: { seconds: 1, travelSeconds: 0.6 },
        airwayTiltAfter: { seconds: 1.5, travelSeconds: 0.6 },
      }), [
        Everyday.stand({ hold: 4 }),
        Everyday.kneel({
          kind: "both", knee: "right", step: 0.5, lower: 0.7, settle: 0.4, hands: 0.5, hold: 0.3,
          rise: false, posture: "entered",
        }),
      ]]],
      meanwhile: [["b", [AutoMovieMotionHumanFloor.lieDown({
        kind: "supine", lead: "right", side: "right", from: "standing", kneel: 1.2, stage: 1.2, hold: 28,
      })]]],
    }),
    socialActCase({
      name: "care-hold-infant", performers: ONE, order: ["held", "relax"],
      seen: [
        { type: "custody", subject: "a", prop: "infant", during: actingDuring("start", "end") },
        { type: "apart", a: { type: "site", prop: "infant", site: "head" }, b: { type: "joint", bone: "leftLowerArm" }, during: actingDuring("held", "relax"), maximum: 0.15 },
        { type: "meet", a: region("palmRight"), b: { type: "site", prop: "infant", site: "back" }, during: actingDuring("held", "relax") },
      ],
      props: [inHand("infant", AutoMovieArchetypeInfant.create({
        location: LOCATION, length: 0.46, head: 0.12, width: 0.14, depth: 0.12, mass: 4, headMass: 1,
      }), "left", "seat")],
      tracks: [["a", "act", () => Tasks.holdInfant({
        prop: "infant", hand: "left", approachSeconds: 0.7, holdSeconds: 2,
        support: { side: "right", site: "back" },
      })]],
    }),
    // Two people face each other over the table, each at one long edge.
    socialActCase({
      name: "care-furniture-move", performers: withPartner(0, 1.4, 180),
      order: ["carried", "arrived", "set"],
      seen: [
        ...(["a", "b"] as const).flatMap((subject) => (["leftHand", "rightHand"] as const).map((part): IMotionFeaturePromise => ({
          type: "contact", subject, part, with: "table", open: true, during: actingDuring("carried", "arrived"),
        }))),
        { type: "travel", point: { type: "root", subject: "table" }, from: actingEvent("carried"), to: actingEvent("arrived"), along: X, minimum: 0.95, maximum: 1.05 },
        // It is off the floor on the way, and on it again at the end.
        { type: "travel", measure: "height", point: { type: "root", subject: "table" }, from: actingEvent("start"), to: actingEvent("carried"), minimum: 0.1 },
        { type: "travel", measure: "height", point: { type: "root", subject: "table" }, from: actingEvent("arrived"), to: actingEvent("set"), maximum: -0.1 },
      ],
      opening: [],
      props: [loose("table", AutoMovieArchetypeTable.create({
        location: LOCATION, kind: "dining", height: 0.75, length: 0.8, mass: 20,
      }, 1), table(0, 0))],
      tracks: [["a", "act", () => move(0, 0)], ["b", "act", () => move(1.4, 180)]],
    }),
  ];
}

/** A place of the first performer lies on the casualty. */
function onCasualty(part: AutoMovieHumanoidRegion, on: AutoMovieHumanoidRegion, during: IMotionFeatureCase.Span): IMotionFeaturePromise {
  return { type: "meet", a: region(part), b: { type: "region", region: on, subject: "b" }, during };
}

/** The table between the two carriers, this far along and this far off the floor. */
function table(x: number, y: number): IAutoMovieRigidTransform {
  return at(x, y, 0.7);
}

/** The part of the carrier on this mark; both keep facing the table. */
function move(z: number, yaw: number): IAutoMovieMotionHumanPlay {
  return Tasks.twoPersonFurnitureMove({
    prop: "table", frame: world(0, 0, 0),
    holders: [
      { subject: "a", side: "left", site: "rearLeftLift" },
      { subject: "a", side: "right", site: "rearRightLift" },
      { subject: "b", side: "left", site: "frontRightLift" },
      { subject: "b", side: "right", site: "frontLeftLift" },
    ],
    rest: table(0, 0), lifted: table(0, 0.12), arrived: table(1, 0.12), destination: table(1, 0),
    route: { target: world(1, 0, z, yaw), facing: "entry" },
    liftSeconds: 1.2, setDownSeconds: 1.2,
  });
}
