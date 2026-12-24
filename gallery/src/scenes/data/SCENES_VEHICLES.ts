import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { StageBuild } from "./StageBuild";

const { act, person, seat, to }: typeof SceneBuild = SceneBuild;
const { scene, shows }: typeof StageBuild = StageBuild;

/**
 * The place-and-stop trajectory for a two-wheeler after its rider takes the seat.
 * Each join into and out of the bend is eased over half a metre, so the
 * steering and the lean read from the curvature turn without a jump.
 */
const TWO_WHEELS: NonNullable<IPlaygroundComposition.IObject["trajectory"]> = {
  at: 4.6,
  cruise: 0.5,
  acceleration: 0.6,
  deceleration: 0.6,
  transition: 0.5,
  legs: [
    { kind: "straight", length: 1.2 },
    { kind: "turn", radius: 3, angle: 15 },
    { kind: "straight", length: 0.6 },
  ],
};

/**
 * The car seat an occupant takes, which names its seat, door handle and
 * aperture.
 */
type SceneCarRole = "driver" | "passenger";

/** One occupant of the car trip and the side it boards from. */
interface ICarRider {
  /** The performer. */
  subject: string;

  /** The scene body. */
  body: string;

  /** The seat role. */
  role: SceneCarRole;

  /** The car's side, 1 on +X. */
  side: number;

  /** The stance beside the closed door, in scene metres. */
  start: Pick<IAutoMovieVector3, "x" | "z">;

  /** The heading of the approach, degrees. */
  approach: number;

  /** The heading at the door before getting in, degrees. */
  enter: number;

  /** The hand that opens the door. */
  hand: "left" | "right";

  /** Hands placed on vehicle controls while seated, and the seconds they take there. */
  controls?: {
    readonly hands: { readonly left?: string; readonly right?: string };
    readonly approach: number;
  };

  /** Named foot supports inside the cabin. */
  feet: ISceneRideFeet;
}

/**
 * Seconds a rider takes to open a car door to 45°, from the first reach. The
 * rider stands in the leaf's sweep and walks round with it, so a shorter time
 * asks more than the fastest walk of some bodies and the hand loses the handle.
 */
const DOOR_OPEN: number = 4.6;

/**
 * Seconds a car door takes to swing shut once its occupant is in (the authored
 * close this scene's doors have always taken).
 */
const DOOR_CLOSE: number = 0.8;

/**
 * Seconds each occupant sits on in the stopped car before the shot ends, so the
 * car stands still at the end (an authored tail).
 */
const SETTLE: number = 1;

/**
 * The longest a ride of the trip can last before the car's `stop` cuts it,
 * seconds: an upper bound the cut always falls inside.
 */
const RIDE_BOUND: number = 12;

/**
 * The car's boarding: the doors open on an authored clock, and the doors shut
 * and the car departs once both occupants are in (each `getIn`'s end), the
 * rides lasting until the car stops.
 */
function carRide(): IScene {
  // The instant the last occupant is in, and after it the doors shut.
  function inside(offset: number): IPlaygroundComposition.IInstant[] {
    return ["drv", "pas"].map(
      (subject: string): IPlaygroundComposition.IInstant => ({
        of: `${subject}:getIn`,
        event: "end",
        offset,
      }),
    );
  }
  // Each door swings once its rider's hand has closed on the handle, and stands
  // open at 45° as that rider's opening ends, however late a slower grip closes.
  function door(subject: string): IPlaygroundComposition.IJointKey[] {
    const of: string = `${subject}:openDoor`;
    return [
      { seconds: 0, value: 0 },
      { seconds: [{ of, event: "gripClosed" }], value: 0 },
      { seconds: [{ of, event: "end" }], value: 45 },
      { seconds: inside(0), value: 45 },
      { seconds: inside(DOOR_CLOSE), value: 0 },
    ];
  }
  const car: IPlaygroundComposition.IObject = {
    ...SceneBuild.stock("car", "sedan", 0, 0),
    joints: {
      driverDoor: door("drv"),
      passengerDoor: door("pas"),
    },
    trajectory: {
      ...TWO_WHEELS,
      at: inside(DOOR_CLOSE),
      cruise: 0.6,
      legs: [
        { kind: "straight", length: 1.1 },
        { kind: "turn", radius: 7, angle: 10 },
        { kind: "straight", length: 0.6 },
      ],
    },
  };
  const riders: readonly ICarRider[] = [
    {
      subject: "drv",
      body: "m1",
      role: "driver",
      side: 1,
      // A step back from the door: 0.35 m from the handle the opening
      // forearm folds into the driver's own torso at the grip on every body,
      // and 5-15 cm farther out clears it (door-environment's measurement).
      start: { x: 1.37, z: -0.08 },
      approach: 270,
      enter: 90,
      hand: "right",
      controls: { hands: { right: "rightSteeringGrip" }, approach: 0.4 },
      feet: { left: "driverLeftRest", right: "accelerator" },
    },
    {
      subject: "pas",
      body: "f1",
      role: "passenger",
      side: -1,
      // The driver's mirror: her handle lies to her left, so her left hand
      // opens it (the right forearm would cross her hips), and she stands
      // where the driver stands, mirrored across the car (at 0.23 m from
      // the handle either forearm folds into her body; at z -0.2 the hand
      // lies inside her hip line and her stepping thigh passes through it
      // as she walks back round the door; door-environment's measurements).
      start: { x: -1.37, z: -0.08 },
      approach: 90,
      enter: 270,
      hand: "left",
      feet: { left: "passengerLeftRest", right: "passengerRightRest" },
    },
  ];
  return SceneBuild.scene(
    {
      id: "car-trip",
      title: "A short car trip",
      summary:
        "A driver and passenger board together, take a gentle bend and come to a stop.",
      setting: "ride",
      roles: { drv: "driver", pas: "passenger" },
      needs: [],
    },
    "car-trip",
    riders.map(
      ({
        subject,
        body,
        role,
        side,
        start,
        approach,
        enter,
        hand,
        controls,
        feet,
      }: ICarRider): SceneBuild.Performer => {
        const ride = (duration: number) => {
          const seated = {
            on: "car",
            duration,
            seat: role + "Seat",
            posture: "seat",
            share: 0,
            feet,
          } as const;
          return controls === undefined ? seated : { ...seated, ...controls };
        };
        return person(subject, body, start.x, start.z, approach, [
          act(
            "openDoor",
            {
              door: "car",
              handle: role + "DoorHandle",
              duration: DOOR_OPEN,
              hand,
              reach: 0.4,
            },
            { anchor: `${subject}:openDoor` },
          ),
          act("walk", { to: to(0.75 * side, -0.2), face: enter }),
          act(
            "getIn",
            {
              seat: seat("car", role + "Seat"),
              approach: { type: "site", entity: "car", site: role + "Seat" },
              settling: 0.35,
              transfer: 0.85,
              swing: 0.65,
              hold: 0.25,
              through: { type: "aperture", entity: "car", id: role + "Aperture" },
              first: "foot",
              gap: 0.03,
            },
            { anchor: `${subject}:getIn` },
          ),
          act("rideSeated", ride(RIDE_BOUND), {
            until: { type: "anchor-event", of: "car:trajectory", event: "stop" },
          }),
          act("rideSeated", ride(SETTLE)),
        ]);
      },
    ),
    [car],
  );
}

/** The vehicle's named foot supports, one per side. */
interface ISceneRideFeet {
  /** The left sole's support point. */
  left: string;

  /** The right sole's support point. */
  right: string;
}

/** Representative occupied vehicle takes with their native controls. */
export const SCENES_VEHICLES: readonly IScene[] = [
  carRide(),
  scene(
    {
      id: "park-a-cart",
      title: "Park a cart",
      summary: "A shopper takes the bar of a trolley, pushes it on and round a corner, and lets it come to rest.",
      setting: "ride",
      roles: { pusher: "shopper" },
    },
    shows("pusher", "m-average", {}, ["pushed-trolley-bend"]),
  ),
  scene(
    {
      id: "a-bicycle-ride",
      title: "A bicycle ride",
      summary: "A cyclist in the saddle takes the grips and the pedals, pedals on and comes to a stop.",
      setting: "ride",
      roles: { rider: "rider" },
    },
    shows("rider", "m-average", {}, ["riding-bicycle"]),
  ),
  scene(
    {
      id: "a-scooter-ride",
      title: "A scooter ride",
      summary: "A rider takes the grips and the floorboard of a scooter, rides on and stops.",
      setting: "ride",
      roles: { rider: "rider" },
    },
    shows("rider", "f-average", {}, ["riding-scooter"]),
  ),
  scene(
    {
      id: "a-motorcycle-ride",
      title: "A motorcycle ride",
      summary: "A rider mounts a motorcycle, takes the footrests and the grips, rides on and stops.",
      setting: "ride",
      roles: { rider: "rider" },
    },
    shows("rider", "m-average", {}, ["riding-mount-motorcycle", "riding-motorcycle"]),
  ),
];
