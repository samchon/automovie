import type {
  IAutoMovieRig,
  IAutoMovieRigEnd,
  IAutoMovieRigFreedom,
  IAutoMovieRigJoint,
  IAutoMovieRigSite,
  IAutoMovieRigSymmetry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { createBarLink } from "./createBarLink";
import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SIDES } from "./TRIAL_SIDES";
import { turnBy } from "./turnBy";

const ZERO: IAutoMovieVector3 = TRIAL_ORIGIN.position;

/** Every coordinate rests at 0. Nobody states a speed, a stiffness or a strength. */
function free(least: number, most: number): IAutoMovieRigFreedom {
  return { range: { least, most }, rest: 0 };
}

function hinges(
  id: string,
  parent: string,
  child: string,
  position: IAutoMovieVector3,
  axes: readonly (readonly [id: string, direction: IAutoMovieVector3, least: number, most: number])[],
): IAutoMovieRigJoint {
  return {
    id, parent, child, frame: { position, rotation: TRIAL_ORIGIN.rotation },
    motion: {
      type: "axes",
      axes: axes.map(([axis, direction, least, most]) => ({ id: axis, motion: "turn", direction, ...free(least, most) })),
    },
  };
}

/** A limb that hangs: `x` raises it forward, `y` toward the right. */
function ball(
  id: string,
  parent: string,
  child: string,
  position: IAutoMovieVector3,
  forward: readonly [number, number],
  outward: readonly [number, number],
  twist: number,
  sign: number,
): IAutoMovieRigJoint {
  const [inner, outer] = outward;
  return {
    id, parent, child, frame: { position, rotation: TRIAL_ORIGIN.rotation },
    motion: {
      type: "ball", axis: { x: 0, y: -1, z: 0 }, side: { x: -1, y: 0, z: 0 },
      x: free(...forward), y: sign < 0 ? free(-inner, outer) : free(-outer, inner), twist: free(-twist, twist),
    },
  };
}

function patch(x: number, from: number, to: number): IAutoMovieRigSite["surface"] {
  return { type: "patch", outline: [{ x: -x, z: from }, { x, z: from }, { x, z: to }, { x: -x, z: to }] };
}

/**
 * The plain person of the trial: 18 links with hands of one piece and a joint
 * at the ball of each foot.
 *
 * It stands upright with hanging arms and the thumbs forward when every
 * coordinate is 0. Its root is the middle between both hips. The radii of the
 * solids, the gyration of the trunk and the place of the heel are test data.
 *
 * @param stature Metres.
 * @param mass Kilograms.
 * @reference Winter 2009, "Biomechanics and Motor Control of Human Movement",
 *   4th ed., chapter 4: length, mass, centre and gyration of each segment as
 *   shares of the stature and the mass of the body. The three joints of the
 *   trunk are placed after de Leva 1996, table 4, from a second source.
 * @reference Hawes and Sovak 1994, Ergonomics 37:1213, as `prepareTravelClock` in
 *   the kinematics package cites it: the ball lies at 0.73 of the length of the
 *   foot.
 * @reference Zhang and Mak 1999, Prosthetics and Orthotics International 23(2),
 *   135-141, as `figureRig` in the human package cites it: friction of the palm. That
 *   the sole holds alike is assumed.
 */
export function createPersonRig(stature: number, mass: number): IAutoMovieRig {
  const h: number = stature;
  const foot: number = 0.152 * h;
  const flesh = { material: "skin" } as const;
  const upward = (share: number): IAutoMovieVector3 => ({ x: 0, y: share * h, z: 0 });
  const trunk = (id: string, length: number, share: number, radius: number): IAutoMovieRig["links"][number] =>
    createBarLink({ id, from: ZERO, to: upward(length), radius: radius * h, mass: share * mass, centre: 0.5, gyration: 0.3, ...flesh });
  const limb = (id: string, length: number, share: number, centre: number, gyration: number, radius: number): IAutoMovieRig["links"][number] =>
    createBarLink({ id, from: ZERO, to: upward(-length), radius: radius * h, mass: share * mass, centre, gyration, ...flesh });
  const sole = (id: string, link: string, position: IAutoMovieVector3, surface: IAutoMovieRigSite["surface"]): IAutoMovieRigSite => ({
    id, on: { type: "link", id: link, frame: { position, rotation: turnBy("z", 180) } }, surface, material: "skin",
  });
  const pairs: readonly string[] = [
    "UpperArm", "Forearm", "Hand", "Thigh", "Shank", "Foot", "Forefoot",
    "Shoulder", "Elbow", "Wrist", "Hip", "Knee", "Ankle", "Ball", "Heel", "Toes", "Palm", "Knuckles",
  ];
  const turned = (of: string, axis: string): IAutoMovieRigSymmetry.IValue => ({ coordinate: { of, axis }, factor: -1, offset: 0 });
  const legLength: number = 0.53;
  return {
    type: "rig", id: "person", location: TRIAL_LOCATION,
    materials: [{ id: "skin", friction: 0.62,restitution: 0, compliance: 0, damping: 0 }],
    links: [
      trunk("pelvis", 0.084, 0.142, 0.04),
      trunk("trunk", 0.124, 0.139, 0.055),
      trunk("chest", 0.098, 0.216, 0.045),
      trunk("head", 0.164, 0.081, 0.05),
      ...TRIAL_SIDES.flatMap(({ side }) => [
        limb(`${side}UpperArm`, 0.186, 0.028, 0.436, 0.322, 0.025),
        limb(`${side}Forearm`, 0.146, 0.016, 0.43, 0.303, 0.022),
        limb(`${side}Hand`, 0.108, 0.006, 0.506, 0.297, 0.02),
        limb(`${side}Thigh`, 0.245, 0.1, 0.433, 0.323, 0.042),
        limb(`${side}Shank`, 0.246, 0.0465, 0.433, 0.302, 0.03),
        createBarLink({
          id: `${side}Foot`, from: { x: 0, y: -0.027 * h, z: -0.25 * foot }, to: { x: 0, y: -0.027 * h, z: 0.75 * foot },
          radius: 0.012 * h, mass: 0.0145 * mass, centre: 0.5, gyration: 0.475, ...flesh,
        }),
        createBarLink({
          id: `${side}Forefoot`, from: ZERO, to: { x: 0, y: 0, z: 0.27 * foot },
          radius: 0.012 * h, mass: 0, centre: 0.5, gyration: 0.3, ...flesh,
        }),
      ]),
    ],
    joints: [
      hinges("waist", "pelvis", "trunk", upward(0.084), [
        ["turn", { x: 0, y: 1, z: 0 }, -45, 45], ["bend", { x: 1, y: 0, z: 0 }, -30, 80], ["side", { x: 0, y: 0, z: 1 }, -35, 35],
      ]),
      hinges("chestJoint", "trunk", "chest", upward(0.124), [["bend", { x: 1, y: 0, z: 0 }, -20, 40]]),
      hinges("neck", "chest", "head", upward(0.098), [
        ["turn", { x: 0, y: 1, z: 0 }, -70, 70], ["bend", { x: 1, y: 0, z: 0 }, -50, 45], ["side", { x: 0, y: 0, z: 1 }, -40, 40],
      ]),
      ...TRIAL_SIDES.flatMap(({ side, sign }) => [
        ball(`${side}Shoulder`, "chest", `${side}UpperArm`, { x: sign * 0.129 * h, y: 0.08 * h, z: 0 }, [-60, 180], [30, 180], 90, sign),
        hinges(`${side}Elbow`, `${side}UpperArm`, `${side}Forearm`, upward(-0.186), [
          ["bend", { x: -1, y: 0, z: 0 }, 0, 150], ["roll", { x: 0, y: -1, z: 0 }, -90, 90],
        ]),
        hinges(`${side}Wrist`, `${side}Forearm`, `${side}Hand`, upward(-0.146), [
          ["bend", { x: 0, y: 0, z: -sign }, -70, 80], ["side", { x: -1, y: 0, z: 0 }, -30, 20],
        ]),
        ball(`${side}Hip`, "pelvis", `${side}Thigh`, { x: sign * 0.0955 * h, y: 0, z: 0 }, [-30, 120], [30, 45], 45, sign),
        hinges(`${side}Knee`, `${side}Thigh`, `${side}Shank`, upward(-0.245), [["bend", { x: 1, y: 0, z: 0 }, 0, 150]]),
        hinges(`${side}Ankle`, `${side}Shank`, `${side}Foot`, upward(-0.246), [
          ["lift", { x: -1, y: 0, z: 0 }, -50, 39], ["roll", { x: 0, y: 0, z: 1 }, -25, 25],
        ]),
        hinges(`${side}Ball`, `${side}Foot`, `${side}Forefoot`, { x: 0, y: -0.027 * h, z: 0.48 * foot }, [
          ["lift", { x: -1, y: 0, z: 0 }, -40, 80],
        ]),
      ]),
    ],
    sites: [
      ...TRIAL_SIDES.flatMap(({ side, sign }): IAutoMovieRigSite[] => [
        sole(`${side}Heel`, `${side}Foot`, { x: 0, y: -0.039 * h, z: -0.25 * foot }, {
          type: "line", points: [{ x: -0.0275 * h, y: 0, z: 0 }, { x: 0.0275 * h, y: 0, z: 0 }], closed: false, radius: 0,
        }),
        sole(`${side}Toes`, `${side}Forefoot`, { x: 0, y: -0.012 * h, z: 0 }, patch(0.0275 * h, 0, 0.27 * foot)),
        {
          id: `${side}Palm`, surface: patch(0.025 * h, -0.025 * h, 0.025 * h), material: "skin",
          on: { type: "link", id: `${side}Hand`, frame: { position: upward(-0.06), rotation: turnBy("z", 90 * sign) } },
        },
        {
          id: `${side}Knuckles`, surface: { type: "point" }, material: "skin",
          on: { type: "link", id: `${side}Hand`, frame: { position: upward(-0.06), rotation: turnBy("z", 180) } },
        },
      ]),
      sole("seat", "pelvis", upward(-0.05), patch(0.1 * h, -0.1 * h, 0.1 * h)),
      {
        id: "chin", surface: { type: "point" }, material: "skin",
        on: { type: "link", id: "head", frame: { position: { x: 0, y: 0.03 * h, z: 0.0458 * h }, rotation: turnBy("x", 90) } },
      },
    ],
    ends: TRIAL_SIDES.flatMap(({ side, sign }): readonly IAutoMovieRigEnd[] => [
      {
        id: `${side}Heel`, from: "pelvis", site: `${side}Heel`,
        rest: { position: { x: sign * 0.0955 * h, y: -legLength * h, z: -0.25 * foot }, rotation: turnBy("z", 180) },
        bend: { type: "toward", joint: `${side}Knee`, direction: { x: 0, y: 0, z: 1 } },
      },
      {
        id: `${side}Toes`, from: "pelvis", site: `${side}Toes`,
        rest: { position: { x: sign * 0.0955 * h, y: -legLength * h, z: 0.48 * foot }, rotation: turnBy("z", 180) },
        bend: { type: "toward", joint: `${side}Knee`, direction: { x: 0, y: 0, z: 1 } },
      },
      {
        id: `${side}Palm`, from: "chest", site: `${side}Palm`,
        rest: { position: { x: sign * 0.129 * h, y: (0.08 - 0.186 - 0.146 - 0.06) * h, z: 0 }, rotation: turnBy("z", 90 * sign) },
        bend: { type: "toward", joint: `${side}Elbow`, direction: { x: 0, y: -Math.SQRT1_2, z: -Math.SQRT1_2 } },
      },
    ]),
    carriers: [{ link: "pelvis", ends: ["leftHeel", "leftToes", "rightHeel", "rightToes"] }],
    symmetries: [{
      id: "side", map: { type: "mirror", point: ZERO, normal: { x: 1, y: 0, z: 0 } },
      parts: pairs.flatMap((name) => [{ from: `left${name}`, to: `right${name}` }, { from: `right${name}`, to: `left${name}` }]),
      values: [
        turned("waist", "side"), turned("waist", "turn"), turned("neck", "side"), turned("neck", "turn"),
        ...TRIAL_SIDES.flatMap(({ side }) => [
          turned(`${side}Shoulder`, "y"), turned(`${side}Shoulder`, "twist"), turned(`${side}Elbow`, "roll"),
          turned(`${side}Hip`, "y"), turned(`${side}Hip`, "twist"), turned(`${side}Ankle`, "roll"),
        ]),
      ],
    }],
  };
}
