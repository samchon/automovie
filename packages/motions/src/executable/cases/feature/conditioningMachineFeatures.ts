import {
  AutoMovieArchetypeExerciseBike,
  AutoMovieArchetypeJumpRope,
  AutoMovieArchetypeRowingMachine,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanWorkout } from "../../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import { MissingMotionFeatureInput } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface IEquipment {
  crouch?: AutoMovieMotionHumanWorkout.IRope["crouch"];
  bike?: { model: AutoMovieArchetypeExerciseBike.IParams; seed: number };
  rower?: { model: AutoMovieArchetypeRowingMachine.IParams; seed: number };
  rope?: { model: Omit<AutoMovieArchetypeJumpRope.IParams, "swing">; seed: number };
}

/**
 * A rider keeps the saddle, pedals and grips while the crank turns, a rower's
 * hips ride the sliding seat while feet and hands stay connected, and a skipper
 * keeps both handles while each turn passes under feet that have left the floor.
 */
export function conditioningMachineFeatures(equipment: IEquipment = {}): readonly IMotionFeatureCase[] {
  return [
    {
      name: "machine-cycling",
      location: { file: "packages/motions/src/executable/cases/feature/conditioningMachineFeatures.ts", line: 30, column: 7 },
      performers: [PERFORMER],
      get props() {
        const item = equipment.bike;
        if (!item) throw new MissingMotionFeatureInput("Missing bike geometry and seed.");
        return [AutoMovieMotionHumanObject.prop({
          id: "machine",
          location: { file: "packages/motions/src/executable/cases/feature/conditioningMachineFeatures.ts", line: 37, column: 11 },
          subject: AutoMovieArchetypeExerciseBike.create(item.model, item.seed),
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
          fixed: true,
        })];
      },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "ride",
        location: { file: "packages/motions/src/executable/cases/feature/conditioningMachineFeatures.ts", line: 45, column: 9 },
        ...AutoMovieMotionHumanWorkout.cycling({
          on: "machine",
          seat: "saddle",
          feet: { left: "leftPedal", right: "rightPedal" },
          hands: { left: "leftGrip", right: "rightGrip" },
          crank: "crank",
          count: 2,
          period: 1,
          ready: 2,
        }),
      }),
      promises: [
        { type: "order", instants: ["drive1", "drive2", "pedalled"] },
        { type: "last", from: "drive1", to: "drive2", minimum: 1 },
        // The saddle carries the rider: the hips keep their place on it.
        {
          type: "travel",
          point: { type: "joint", bone: "hips" },
          from: "drive1",
          to: "drive2",
          measure: "distance",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        ...held(["leftHand", "rightHand", "leftFoot", "rightFoot"], "drive1", "pedalled"),
      ],
    },
    {
      name: "machine-rowing",
      location: { file: "packages/motions/src/executable/cases/feature/conditioningMachineFeatures.ts", line: 74, column: 7 },
      performers: [PERFORMER],
      get props() {
        const item = equipment.rower;
        if (!item) throw new MissingMotionFeatureInput("Missing rowing machine geometry, travel limits and seed.");
        return [AutoMovieMotionHumanObject.prop({
          id: "machine",
          location: { file: "packages/motions/src/executable/cases/feature/conditioningMachineFeatures.ts", line: 81, column: 11 },
          subject: AutoMovieArchetypeRowingMachine.create(item.model, item.seed),
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
          fixed: true,
        })];
      },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "row",
        location: { file: "packages/motions/src/executable/cases/feature/conditioningMachineFeatures.ts", line: 89, column: 9 },
        ...AutoMovieMotionHumanWorkout.rowing({
          on: "machine",
          seat: "seat",
          feet: { left: "leftFoot", right: "rightFoot" },
          hands: { left: "leftGrip", right: "rightGrip" },
          seatTravel: "seatTravel",
          handleTravel: "handleTravel",
          seatStroke: 0.5,
          handleStroke: 0.8,
          count: 2,
          ready: 2,
          legs: 0.6,
          pull: 0.4,
          handsAway: 0.4,
          recover: 0.8,
        }),
      }),
      promises: [
        { type: "order", instants: ["finish1", "finish2", "returned"] },
        // The hips ride the seat back through the drive.
        {
          type: "travel",
          point: { type: "joint", bone: "hips" },
          from: { type: "film", bound: "start" },
          to: "finish1",
          measure: "floor",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        ...held(["leftHand", "rightHand", "leftFoot", "rightFoot"], "finish1", "returned"),
      ],
    },
    {
      name: "machine-jump-rope",
      location: { file: "packages/motions/src/executable/cases/feature/conditioningMachineFeatures.ts", line: 123, column: 7 },
      performers: [PERFORMER],
      get props() {
        const item = equipment.rope;
        if (!item) throw new MissingMotionFeatureInput("Missing installed rope mass, cable and handle selection or seed.");
        return [AutoMovieMotionHumanObject.prop({
          id: "rope",
          location: { file: "packages/motions/src/executable/cases/feature/conditioningMachineFeatures.ts", line: 130, column: 11 },
          subject: AutoMovieArchetypeJumpRope.create({
            ...item.model, swing: { separation: 0.6, reach: 0.9 },
          }, item.seed),
          frame: { position: { x: 0, y: 0.9, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
        })];
      },
      get composition() {
        if (!equipment.crouch) throw new MissingMotionFeatureInput("Missing rope turn and landing crouch pose.");
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "skip",
          location: { file: "packages/motions/src/executable/cases/feature/conditioningMachineFeatures.ts", line: 141, column: 11 },
          ...AutoMovieMotionHumanWorkout.jumpRope({
            prop: "rope", crouch: equipment.crouch,
            rotation: "ropeTurn",
            leftGrip: "leftGrip",
            rightGrip: "rightGrip",
            count: 3,
            period: 0.6,
            flight: 0.25,
            enter: 1,
          }),
        });
      },
      promises: [
        { type: "order", instants: ["ropeUnder1", "ropeUnder2", "ropeUnder3"] },
        // Both feet are off the floor while the cord passes under them.
        {
          type: "height",
          bones: ["leftFoot", "rightFoot"],
          during: { type: "at", instants: ["ropeUnder1", "ropeUnder2"] },
          minimum: 0,
        },
        ...held(["leftHand", "rightHand"], "ropeUnder1", "ropeUnder3"),
      ],
    },
  ];
}

/** The parts stay connected from one instant to another. */
function held(
  parts: readonly ("leftHand" | "rightHand" | "leftFoot" | "rightFoot")[],
  from: IMotionFeatureCase.Instant,
  to: IMotionFeatureCase.Instant,
): IMotionFeaturePromise[] {
  return parts.map(
    (part): IMotionFeaturePromise => ({
      type: "contact",
      part,
      open: true,
      during: { type: "between", from, to },
    }),
  );
}

/** The athlete. */
const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};
