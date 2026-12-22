import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { DOUBLE_SCULL_BLADE_LENGTH } from "./DOUBLE_SCULL_BLADE_LENGTH";
import { DOUBLE_SCULL_CARBON } from "./DOUBLE_SCULL_CARBON";
import { DOUBLE_SCULL_DECK } from "./DOUBLE_SCULL_DECK";
import { DOUBLE_SCULL_PLATE } from "./DOUBLE_SCULL_PLATE";
import { DOUBLE_SCULL_RIM } from "./DOUBLE_SCULL_RIM";
import { DOUBLE_SCULL_SEAT } from "./DOUBLE_SCULL_SEAT";
import { DOUBLE_SCULL_WORK } from "./DOUBLE_SCULL_WORK";

type Affordance = AutoMovieArchetypeDoubleScull.Affordance;

/**
 * One sculler's place: a seat sliding on two rails, the angled footplates and a
 * pair of sculls, each turning in the sweep, the dip and the feather at its
 * lock.
 *
 * @param station Which of the two places.
 * @param at The seat's place along the shell at the catch, metres.
 * @param oarLength Each scull's overall length, metres.
 */
export function declareSculler(
  station: AutoMovieArchetypeDoubleScull.Station,
  at: number,
  oarLength: number,
): Pick<
  IAutoMovieModelDeclaration<Affordance, AutoMovieArchetypeDoubleScull.Dimension>,
  "parts" | "connections" | "joints" | "sites"
> {
  const { y: top, depth, width, travel } = DOUBLE_SCULL_SEAT;
  const carbon = { color: DOUBLE_SCULL_CARBON };
  const rail: number = top - 0.045;
  const inboard: number = 0.88;
  const outboard: number = (oarLength - inboard);
  const grip = { length: 0.115, radius: 0.017 };
  const blade = { width: 0.22, thickness: 0.012 };
  // The rower faces aft, so the left scull stands toward -X; its lock is the
  // higher one.
  const sculls = (
    [
      ["Left", -1, DOUBLE_SCULL_WORK.high],
      ["Right", 1, DOUBLE_SCULL_WORK.low],
    ] as const
  ).map(([side, sign, work]) => {
    const name = `${station}${side}` as const;
    const lock: IAutoMovieModelAnchor = {
      part: null,
      offset: { x: sign * 0.795, y: top + work, z: at - 0.035 },
    };
    return { name, sign, lock };
  });
  // A place along the loom, metres outboard of the lock.
  const along = (
    { lock, sign }: (typeof sculls)[number],
    distance: number,
  ): IAutoMovieModelAnchor => ({
    ...lock,
    reach: { x: sign * distance },
  });
  const boxes = declareBoxes([
    ...[-1, 1].map(
      (side): IBoxRow => ({
        id: `${station}-rail-${side}`,
        size: [0.023, 0.035, travel + depth],
        on: { part: null, offset: { x: side * 0.105, y: rail, z: at + travel / 2 } },
        ...carbon,
      }),
    ),
    {
      id: `${station}-seat`,
      size: [width, 0.03, depth],
      on: { part: null, offset: { y: top, z: at } },
      by: { y: "max" },
      ...carbon,
    },
    ...sculls.flatMap((scull): IBoxRow[] => [
      {
        id: `${scull.name}-footplate`,
        size: [DOUBLE_SCULL_PLATE.width, 0.024, DOUBLE_SCULL_PLATE.depth],
        on: {
          part: null,
          offset: { x: scull.sign * 0.067, y: -0.015, z: at - 0.47 },
          turn: { x: DOUBLE_SCULL_PLATE.tilt },
        },
        ...carbon,
      },
      {
        id: `${scull.name}-blade`,
        size: [DOUBLE_SCULL_BLADE_LENGTH, blade.width, blade.thickness],
        on: along(scull, outboard),
        by: { x: scull.sign > 0 ? "max" : "min" },
        color: DOUBLE_SCULL_DECK,
      },
    ]),
  ]);
  return {
    parts: [
      ...boxes.parts,
      ...sculls.flatMap(
        (scull): IAutoMovieModelElement[] => [
          {
            id: `${scull.name}-rigger`,
            shape: {
              type: "strut",
              radius: 0.016,
              from: {
                part: null,
                offset: { x: scull.sign * 0.17, y: DOUBLE_SCULL_RIM, z: at + 0.205 },
              },
              to: scull.lock,
            },
            ...carbon,
          },
          {
            id: `${scull.name}-grip`,
            shape: {
              type: "strut",
              radius: grip.radius,
              from: along(scull, -inboard),
              to: along(scull, grip.length - inboard),
            },
            ...carbon,
          },
          {
            id: `${scull.name}-shaft`,
            shape: {
              type: "strut",
              radius: 0.019,
              from: along(scull, grip.length - inboard),
              // To the blade's inner face.
              to: { part: `${scull.name}-blade`, align: { x: scull.sign > 0 ? "min" : "max" } },
            },
            ...carbon,
          },
        ],
      ),
    ],
    connections: boxes.connections,
    joints: [
      {
        id: `${station}Slide`,
        kind: "slider",
        at: {
          part: null,
          offset: { y: rail, z: at },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel,
        carries: [`${station}-seat`],
      },
      ...sculls.flatMap(
        ({ name, sign, lock }): IAutoMovieModelJoint<Affordance>[] => [
          {
            id: `${name}Sweep`,
            kind: "wheel",
            at: {
              ...lock,
              facing: {
                out: { x: 0, y: -sign, z: 0 },
                along: { x: 0, y: 0, z: 1 },
              },
            },
            travel: 60,
            carries: [],
          },
          {
            id: `${name}Dip`,
            kind: "hinge",
            at: {
              ...lock,
              facing: {
                out: { x: 0, y: 0, z: sign },
                along: { x: sign, y: 0, z: 0 },
              },
            },
            travel: 15,
            reverse: 20,
            carries: [`${name}-grip`, `${name}-shaft`],
            rides: `${name}Sweep`,
          },
          {
            id: `${name}Feather`,
            kind: "hinge",
            at: {
              ...lock,
              facing: {
                out: { x: sign, y: 0, z: 0 },
                along: { x: 0, y: 1, z: 0 },
              },
            },
            travel: 90,
            carries: [`${name}-blade`],
            rides: `${name}Dip`,
          },
        ],
      ),
    ],
    sites: [
      {
        id: `${station}Seat`,
        kind: "seat",
        at: {
          part: `${station}-seat`,
          align: { y: "max", z: "min" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        depth,
        width,
        workingSeat: true,
        footrests: { left: `${station}LeftFoot`, right: `${station}RightFoot` },
      },
      ...sculls.flatMap(({ name, sign }): IAutoMovieModelSite<Affordance>[] => [
        {
          id: `${name}Foot`,
          kind: "surface",
          at: {
            part: `${name}-footplate`,
            align: { y: "max" },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
          },
          width: DOUBLE_SCULL_PLATE.width,
          depth: DOUBLE_SCULL_PLATE.depth,
        },
        {
          id: `${name}Handle`,
          kind: "handle",
          symmetry: "round",
          at: {
            part: `${name}-grip`,
            axes: "model",
            facing: {
              out: { x: 0, y: 1, z: 0 },
              along: { x: -sign, y: 0, z: 0 },
            },
          },
          grip: "power",
          aperture: 2 * grip.radius,
          length: grip.length,
        },
        {
          id: `${name}BladeTip`,
          kind: "surface",
          at: {
            part: `${name}-blade`,
            align: { x: sign > 0 ? "max" : "min" },
            facing: {
              out: { x: sign, y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          width: blade.thickness,
          depth: blade.width,
        },
      ]),
    ],
  };
}
