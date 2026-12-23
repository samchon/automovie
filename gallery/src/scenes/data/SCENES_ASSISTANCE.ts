import type { IAutoMovieMotionHumanAidWalk } from "@automovie/interface";
import type { AutoMovieMotionHumanLocomotion } from "@automovie/motions";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, mutual, object, person, scene, seat, to }: typeof SceneBuild =
  SceneBuild;

/**
 * One floor aid's stage: its archetype, scene title, body and authored walk
 * action.
 */
interface IAidStage {
  /** Scene identifier and seed. */
  id: string;

  /** Scene title. */
  title: string;

  /** The scene body that walks with it. */
  body: string;

  /** The placed aid prop. */
  aid: IPlaygroundComposition.IObject;

  /** The authored aid-walk action. */
  walk: SceneBuild.Action;
}

/** One route starts, changes heading and comes to a grounded stop. */
const ROUTE: readonly [
  IAutoMovieMotionHumanAidWalk.IStation,
  ...IAutoMovieMotionHumanAidWalk.IStation[],
] = [
  { x: 0, z: 0.18, duration: 0.84 },
  { x: 0.035, z: 0.36, turn: 16, duration: 0.9 },
  { x: 0.095, z: 0.51, turn: 25, duration: 1.05 },
];

/** The walker route keeps each bilateral lift within a short staged reach. */
const WALKER_ROUTE: typeof ROUTE = [
  { x: 0, z: 0.12, duration: 0.84 },
  { x: 0.018, z: 0.24, turn: 8, duration: 0.9 },
  { x: 0.049, z: 0.34, turn: 15, duration: 1.05 },
];

/** Hold the earlier footstep durations after the aid advances and settles. */
function bracedStations(
  route: typeof ROUTE,
  load: number,
): readonly [
  AutoMovieMotionHumanLocomotion.IStation,
  ...AutoMovieMotionHumanLocomotion.IStation[],
] {
  const advance: number = 0.2;
  const settle: number = 0.06;
  const mapStation = (
    station: IAutoMovieMotionHumanAidWalk.IStation,
  ): AutoMovieMotionHumanLocomotion.IStation => ({
    ...station,
    duration: advance + settle + station.duration,
    brace: { advance, settle, lead: station.duration / 2, load },
  });
  const [first, ...rest] = route;
  return [mapStation(first), ...rest.map(mapStation)];
}

/** The three recorded floor-aid props and the body that fits each stage mark. */
const AIDS: readonly IAidStage[] = [
  {
    id: "walking-with-cane",
    title: "Walking with a cane",
    body: "m1",
    aid: object("aid", "createMobilityAid", "cane", -0.29, 0.16, 0, 0, {
      height: 0.94, handleDiameter: 0.032, handleLength: 0.13, mass: 0.39,
    }),
    walk: act("aidWalk", {
      kind: "cane",
      hand: "right",
      prop: "aid",
      origin: to(0, 0),
      reach: 0.45,
      clearance: 0.06,
      footLift: 0.06,
      stations: bracedStations(ROUTE, 0.15),
    }, { anchor: "aided-walk" }),
  },
  {
    id: "walking-with-walker",
    title: "Walking with a walker",
    body: "m1",
    aid: object("aid", "createMobilityAid", "walker", 0, 0.13, 0, 0, {
      variant: "standard",
      diameter: 0.027, depth: 0.4572, wheelWidth: 0.024,
    }),
    walk: act("aidWalk", {
      kind: "walker",
      trail: "left",
      prop: "aid",
      origin: to(0, 0),
      reach: 0.45,
      clearance: 0.06,
      footLift: 0.06,
      stations: bracedStations(WALKER_ROUTE, 0.22),
    }, { anchor: "aided-walk" }),
  },
  {
    id: "walking-with-crutch",
    title: "Walking with a forearm crutch",
    body: "f1",
    aid: object("aid", "createCrutch", undefined, -0.22, 0.15, 0, 0, {
      height: 0.96, shaft: 0.011, baseRadius: 0.023, baseHeight: 0.037, cuffSection: 0.007, topSetback: 0.06,
    }),
    walk: act("aidWalk", {
      kind: "crutch",
      hand: "right",
      prop: "aid",
      origin: to(0, 0),
      reach: 0.45,
      clearance: 0.06,
      footLift: 0.06,
      stations: bracedStations(ROUTE, 0.19),
    }, { anchor: "aided-walk" }),
  },
];

/**
 * Aid travel and an interrupted room walk followed by a supported seat
 * transfer.
 */
export const SCENES_ASSISTANCE: readonly IScene[] = [
  ...AIDS.map(({ id, title, body, aid, walk }: IAidStage): IScene =>
    scene(
      {
        id,
        title,
        summary:
          "The walker begins moving, turns, and comes to a stop with the aid set on the floor.",
        setting: "everyday",
        roles: { walker: "walker" },
        needs: [],
        view: "three-quarter",
        bodySwap: false,
      },
      id,
      [person("walker", body, 0, 0, 0, [walk])],
      [aid],
    ),
  ),
  scene(
    {
      id: "supported-chair-to-bed",
      title: "From the chair to the bed",
      summary:
        "One person steadies another as they rise from a chair, move beside the bed, and sit down before their hands separate.",
      setting: "everyday",
      roles: { helper: "helper", recipient: "recipient" },
      needs: [],
      view: "three-quarter",
      bodySwap: false,
    },
    "chair-to-bed",
    [
      person("helper", "m1", -0.14, -0.36, 160, [act("stand", { hold: 0.25 })]),
      person("recipient", "f1", -0.2, -0.72, -90, [
        act("everydaySit", { seat: seat("chair"), descent: 0.55, forward: 0.35, settle: 0.4, hold: 0.25 }),
      ]),
    ],
    [
      { ...object("chair", "createSeat", "dining", 0.22, -0.72, -90, 0, { mass: 5 }), fixed: true },
      { ...object("bed", "createBed", "single", 0.45, 0.5, 0, 0, { height: 0.49, mass: 40, thickness: 0.2 }), fixed: true },
    ],
    [
      mutual({
        name: "assistedTransfer",
        cast: { helper: "helper", helped: "recipient" },
        params: {
          from: { prop: "chair", point: "seat" },
          to: { prop: "bed", point: "rightSide", along: -0.66 },
          clasp: { x: 0.01, y: 0.88, z: -0.68 },
          hand: "right",
          lead: "right",
          duration: 0.55,
          footLift: 0.06,
          upright: "entered",
          seated: "entered",
        },
      }),
    ],
  ),
];
