import {
  AutoMovieArchetypeExerciseBike,
  AutoMovieArchetypeJumpRope,
  AutoMovieArchetypeRowingMachine,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanWorkout } from "../../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import { MissingMotionFeatureInput } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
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
      location: here(),
      performers: [PERFORMER],
      get props() {
        const item = equipment.bike;
        if (!item) throw new MissingMotionFeatureInput("Missing bike geometry and seed.");
        return [AutoMovieMotionHumanObject.prop({
          id: "machine",
          location: here(),
          subject: AutoMovieArchetypeExerciseBike.create(item.model, item.seed),
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
          fixed: true,
        })];
      },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "ride",
        location: here(),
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
        // The crank goes round twice, with both pedals and the feet on them.
        ...SIDES.flatMap((side): IMotionFeaturePromise[] => {
          const pedal: IMotionFeaturePoint = { type: "site", prop: "machine", site: `${side}Pedal` };
          const foot: IMotionFeaturePoint = { type: "region", region: sided("footTop", side) };
          const ride: IMotionFeatureCase.IBetween = { type: "between", from: "drive1", to: "pedalled" };
          return [
            ...[pedal, foot].map((point): IMotionFeaturePromise =>
              ({ type: "circles", point, along: ACROSS, count: 2, during: ride })),
            { type: "apart", a: foot, b: pedal, during: ride, maximum: 0.15 },
            // Half a turn on, the pedal is a whole stroke away: twice the crank's 165 mm.
            { type: "travel", point: pedal, from: "drive1", to: { type: "share", from: "drive1", to: "drive2", share: 0.5 }, minimum: 0.3, maximum: 0.36 },
            gripped(side, "machine", ride),
          ];
        }),
      ],
    },
    {
      name: "machine-rowing",
      location: here(),
      performers: [PERFORMER],
      get props() {
        const item = equipment.rower;
        if (!item) throw new MissingMotionFeatureInput("Missing rowing machine geometry, travel limits and seed.");
        return [AutoMovieMotionHumanObject.prop({
          id: "machine",
          location: here(),
          subject: AutoMovieArchetypeRowingMachine.create(item.model, item.seed),
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
          fixed: true,
        })];
      },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "row",
        location: here(),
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
        // Legs first, then the arms; the hands go away before the seat comes back.
        ...rowed(HIPS, "catch1", "legsEnd1", 0.4, 0.6), ...rowed(HIPS, "legsEnd1", "finish1", 0, 0.08),
        ...rowed(HANDLE, "catch1", "legsEnd1", 0.4, 0.6), ...rowed(HANDLE, "legsEnd1", "finish1", 0.2, 0.4),
        ...rowed(HANDLE, "finish1", "handsAway1", 0.2, 0.4), ...rowed(HIPS, "finish1", "handsAway1", 0, 0.08),
        ...rowed(HIPS, "handsAway1", "catch2", 0.4, 0.6),
        ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
          gripped(side, "machine", { type: "between", from: "catch1", to: "returned" }),
          {
            type: "apart", a: { type: "region", region: sided("footTop", side) },
            b: { type: "site", prop: "machine", site: `${side}Foot` },
            during: { type: "between", from: "catch1", to: "returned" }, maximum: 0.2,
          },
        ]),
      ],
    },
    {
      name: "machine-jump-rope",
      location: here(),
      performers: [PERFORMER],
      get props() {
        const item = equipment.rope;
        if (!item) throw new MissingMotionFeatureInput("Missing installed rope mass, cable and handle selection or seed.");
        return [AutoMovieMotionHumanObject.prop({
          id: "rope",
          location: here(),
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
          location: here(),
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
        // Both feet are off the floor while the cord passes under them, once in every turn.
        {
          type: "height",
          bones: ["leftFoot", "rightFoot"],
          during: { type: "at", instants: ["ropeUnder1", "ropeUnder2", "ropeUnder3"] },
          minimum: 0,
        },
        ...SIDES.map((side): IMotionFeaturePromise => ({
          type: "past", point: { type: "region", region: sided("sole", side) }, of: CORD, along: UP,
          during: { type: "at", instants: ["ropeUnder1", "ropeUnder2", "ropeUnder3"] }, minimum: 0,
        })),
        {
          type: "circles", point: CORD, along: ACROSS, count: 3,
          during: { type: "between", from: "turn1", to: { type: "film", bound: "end" } },
        },
        ...SIDES.map((side) => gripped(side, "rope", { type: "between", from: "turn1", to: "ropeUnder3" })),
        { type: "end", base: "standing" },
      ],
    },
  ];
}

/** A hand's grip stays on its own grip of the equipment. */
function gripped(side: AutoMovieHumanSide, prop: string, during: IMotionFeatureCase.Span): IMotionFeaturePromise {
  return {
    type: "meet", a: { type: "socket", socket: sided("grip", side) }, b: { type: "site", prop, site: `${side}Grip` }, during,
  };
}

/** How far a point goes along the rail between two instants. */
function rowed(
  point: IMotionFeaturePoint, from: string, to: string, minimum: number, maximum: number,
): readonly IMotionFeaturePromise[] {
  return [{ type: "travel", point, from, to, measure: "floor", minimum, maximum }];
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const HIPS: IMotionFeaturePoint = { type: "joint", bone: "hips" };
const HANDLE: IMotionFeaturePoint = { type: "site", prop: "machine", site: "leftGrip" };

/** The middle of the cord, overhead as a turn begins. */
const CORD: IMotionFeaturePoint = { type: "site", prop: "rope", site: "cordTop" };
const ACROSS: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** The athlete. */
const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};
