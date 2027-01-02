import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRig,
  IAutoMovieRigEnd,
  IAutoMovieRigJoint,
  IAutoMovieRigSite,
  IAutoMovieRigSymmetry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { createBarLink } from "./createBarLink";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SIDES } from "./TRIAL_SIDES";
import { turnBy } from "./turnBy";

const FORWARD: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
const BACKWARD: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const ROLL: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

interface ILimb {
  readonly place: "Fore" | "Hind";
  /** Of the first joint from the root, shares of the withers. */
  readonly y: number;
  readonly z: number;
  /** The first joint and its ranges. */
  readonly first: string;
  readonly swing: readonly [least: number, most: number];
  readonly spread: number;
  readonly bars: readonly IBar[];
}

interface IBar {
  readonly link: string;
  /** Share of the withers. */
  readonly length: number;
  /** Degrees from straight down toward the front. */
  readonly lean: number;
  /** The hinge above it. The first bar has the joint of the limb. */
  readonly hinge?: { readonly joint: string; readonly axis: string; readonly about: IAutoMovieVector3; readonly range: readonly [least: number, most: number] };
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
      axes: axes.map(([axis, direction, least, most]) => ({ id: axis, motion: "turn", direction, range: { least, most }, rest: 0 })),
    },
  };
}

/** The end of a bar that hangs and leans toward the front by some degrees. */
function hang(length: number, lean: number): IAutoMovieVector3 {
  const angle: number = (lean * Math.PI) / 180;
  return { x: 0, y: -length * AutoMovieGeometryMath.cos(angle), z: length * AutoMovieGeometryMath.sin(angle) };
}

/**
 * The plain horse of the trial: a trunk, neck and head and four limbs of four
 * bars.
 *
 * It stands square when every coordinate is 0. Its root lies in the middle
 * between the shoulder and the hip joints. The mass of its segments is unknown
 * here, so every link states `null` and nobody may call it balanced. The solids
 * and the size of the hooves are test data. Each end rests under the first joint
 * of its limb.
 *
 * Lengths, stance and track of the bars match the `AutoMovieArchetypeHorse.BODY`
 * proportions (`HORSE_LENGTHS`, `HORSE_STANCE` and the trunk width in
 * `packages/archetypes/src/internal/templates/equid/quadruped-anatomy/HORSE_BODY.ts`)
 * in `@automovie/archetypes` as shares of the height. The distal hinge ranges
 * below the shoulder and the hip match `EQUID_JOINTS`, derived from
 * `EQUID_JOINT_ANGLES` and the stance rest offsets in
 * `packages/archetypes/src/internal/templates/equid/equid-body/`, counted from
 * the square stance; the neck and head ranges match the `neck` and `head` rows
 * of `DOG_JOINTS` in `packages/archetypes/src/internal/templates/equid/quadruped-anatomy/DOG_JOINTS.ts`.
 * The shoulder and hip swing and spread are this coarse trial's own totals.
 * This trial fixture holds those figures as plain `IAutoMovieRig` data because
 * `@automovie/kinematics` does not depend on `@automovie/archetypes`.
 *
 * @param withers Height at the withers, metres.
 * @reference [dm_control](https://github.com/google-deepmind/dm_control): quadruped neck, head, shoulder and hip joint range totals.
 */
export function createHorseRig(withers: number): IAutoMovieRig {
  const w: number = withers;
  const limbs: readonly ILimb[] = [
    { place: "Fore", y: -0.065, z: 0.4065, first: "Shoulder", swing: [-60, 40], spread: 15, bars: [
      { link: "Arm", length: 0.189, lean: -46.5 },
      { link: "Shank", length: 0.236, lean: 0, hinge: { joint: "Elbow", axis: "open", about: BACKWARD, range: [-91.8, 15.1] } },
      { link: "Cannon", length: 0.173, lean: 0, hinge: { joint: "Carpus", axis: "fold", about: BACKWARD, range: [-13.9, 159.2] } },
      { link: "Pastern", length: 0.114, lean: 32.6, hinge: { joint: "Fetlock", axis: "sink", about: FORWARD, range: [-107.6, 39.2] } },
    ] },
    { place: "Hind", y: 0.0165, z: -0.4065, first: "Hip", swing: [-60, 130], spread: 30, bars: [
      { link: "Thigh", length: 0.221, lean: 25 },
      { link: "Gaskin", length: 0.237, lean: -35, hinge: { joint: "Stifle", axis: "open", about: FORWARD, range: [-65.5, 44.4] } },
      { link: "Cannon", length: 0.227, lean: 0, hinge: { joint: "Tarsus", axis: "open", about: BACKWARD, range: [-119, 34] } },
      { link: "Pastern", length: 0.113, lean: 32.6, hinge: { joint: "Fetlock", axis: "sink", about: FORWARD, range: [-137.3, 35.6] } },
    ] },
  ];
  const bar = (id: string, to: IAutoMovieVector3, radius: number): IAutoMovieRig["links"][number] =>
    createBarLink({ id, from: TRIAL_ORIGIN.position, to, radius: radius * w, material: "horn", mass: null, centre: 0.5, gyration: 0.3 });
  const poll: IAutoMovieVector3 = { x: 0, y: 0.33 * w, z: 0.27 * w };
  const nose: IAutoMovieVector3 = { x: 0, y: -0.31 * w, z: 0.18 * w };
  const mouth: number = 1 - 0.03 / AutoMovieGeometryMath.hypot(0.31, 0.18);
  const names: readonly string[] = [
    ...limbs.flatMap(({ place, first, bars }) => [
      `${place}Hoof`, `${place}${first}`,
      ...bars.flatMap(({ link, hinge }) => [`${place}${link}`, ...(hinge === undefined ? [] : [`${place}${hinge.joint}`])]),
    ]),
  ];
  const turned = (of: string, axis: string): IAutoMovieRigSymmetry.IValue => ({ coordinate: { of, axis }, factor: -1, offset: 0 });
  return {
    type: "rig", id: "horse",
    materials: [{ id: "horn", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [
      createBarLink({
        id: "trunk", from: { x: 0, y: 0, z: -0.4065 * w }, to: { x: 0, y: 0, z: 0.4065 * w },
        radius: 0.17 * w, material: "horn", mass: null, centre: 0.5, gyration: 0.3,
      }),
      bar("neck", poll, 0.07),
      bar("head", nose, 0.05),
      ...TRIAL_SIDES.flatMap(({ side }) => limbs.flatMap(({ place, bars }) =>
        bars.map(({ link, length, lean }) => bar(`${side}${place}${link}`, hang(length * w, lean), 0.025)))),
    ],
    joints: [
      hinges("neckRoot", "trunk", "neck", { x: 0, y: 0.19 * w, z: 0.4065 * w }, [
        ["turn", { x: 0, y: 1, z: 0 }, -70, 70], ["bend", BACKWARD, -70, 180], ["side", ROLL, -140, 140],
      ]),
      hinges("poll", "neck", "head", poll, [["bend", BACKWARD, -30, 15]]),
      ...TRIAL_SIDES.flatMap(({ side, sign }) => limbs.flatMap(({ place, y, z, first, swing, spread, bars }) => bars.map(({ link, hinge }, index) => {
        const child: string = `${side}${place}${link}`;
        const above: IBar | undefined = bars[index - 1];
        return above === undefined || hinge === undefined
          ? hinges(`${side}${place}${first}`, "trunk", child, { x: sign * 0.105 * w, y: y * w, z: z * w }, [
            ["swing", FORWARD, swing[0], swing[1]], ["spread", ROLL, -spread, spread],
          ])
          : hinges(`${side}${place}${hinge.joint}`, `${side}${place}${above.link}`, child, hang(above.length * w, above.lean), [
            [hinge.axis, hinge.about, hinge.range[0], hinge.range[1]],
          ]);
      }))),
    ],
    sites: [
      ...TRIAL_SIDES.flatMap(({ side }) => limbs.flatMap(({ place, bars }) => bars.slice(-1).map(({ link, length, lean }): IAutoMovieRigSite => ({
        id: `${side}${place}Hoof`, material: "horn",
        on: { type: "link", id: `${side}${place}${link}`, frame: { position: hang(length * w, lean), rotation: turnBy("z", 180) } },
        surface: {
          type: "patch",
          outline: [{ x: -0.035 * w, z: -0.04 * w }, { x: 0.035 * w, z: -0.04 * w }, { x: 0.035 * w, z: 0.04 * w }, { x: -0.035 * w, z: 0.04 * w }],
        },
        holds: { x: { type: "rested" }, z: { type: "rested" } },
      })))),
      {
        id: "mouth", material: "horn", surface: { type: "point" },
        on: { type: "link", id: "head", frame: { position: { x: 0, y: mouth * nose.y, z: mouth * nose.z }, rotation: turnBy("z", 180) } },
      },
    ],
    ends: TRIAL_SIDES.flatMap(({ side, sign }) => limbs.map(({ place, y, z, bars }): IAutoMovieRigEnd => ({
      id: `${side}${place}Hoof`, from: "trunk", site: `${side}${place}Hoof`,
      rest: { position: { x: sign * 0.105 * w, y: (y - limbHeight(bars)) * w, z: z * w }, rotation: turnBy("z", 180) },
      bend: place === "Fore"
        ? { type: "toward", joint: `${side}ForeCarpus`, direction: { x: 0, y: 0, z: 1 } }
        : { type: "toward", joint: `${side}HindTarsus`, direction: { x: 0, y: 0, z: -1 } },
    }))),
    carriers: [{ link: "trunk", ends: TRIAL_SIDES.flatMap(({ side }) => limbs.map(({ place }) => `${side}${place}Hoof`)) }],
    symmetries: [{
      id: "side", map: { type: "mirror", point: TRIAL_ORIGIN.position, normal: { x: 1, y: 0, z: 0 } },
      parts: names.flatMap((name) => [{ from: `left${name}`, to: `right${name}` }, { from: `right${name}`, to: `left${name}` }]),
      values: [
        turned("neckRoot", "side"), turned("neckRoot", "turn"),
        ...TRIAL_SIDES.flatMap(({ side }) => limbs.map(({ place, first }) => turned(`${side}${place}${first}`, "spread"))),
      ],
    }],
  };
}

/** How far the hoof lies below the first joint in the square stance, share of the withers. */
function limbHeight(bars: readonly IBar[]): number {
  return bars.reduce((sum, { length, lean }) => sum - hang(length, lean).y, 0);
}
