import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagingGoal,
  IAutoMovieStagingMeetingLaw,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { ITimed } from "../../staging-compilation/ITimed";
import { standCurve } from "../../staging-compilation/standCurve";
import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import { atMoment } from "./atMoment";
import { createBlockRig } from "./createBlockRig";
import { goalOnPlace } from "./goalOnPlace";
import { momentAt } from "./momentAt";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { spanOf } from "./spanOf";
import { withTimed } from "./withTimed";

type Point = readonly [number, number, number];

/** Seconds of the staging. The blow is at the first one. */
const LIFE = { start: 0, end: 3 };

/**
 * Work on a blow: a hand of 2 kg comes from below at 3 m/s and meets a block of 2 kg, both cubes of
 * 0.2 m, at 1 s.
 *
 * @param props.law What both do as they touch. Absent, nothing states it.
 * @param props.site Where the block is met: its centre `middle`, or `side`, 0.1 m along X from it.
 * @param props.short Metres by which the hand ends below the block. Absent, 0.
 * @param props.leaves Straight way of the block behind the blow, to a place at 2 s. Absent, it stays.
 * @param props.more What is declared beside it. The moments are `begin`, `hit` and `lands`.
 */
export function playBlow<Value>(
  props: {
    readonly law?: IAutoMovieStagingMeetingLaw;
    readonly site?: "middle" | "side";
    readonly short?: number;
    readonly leaves?: Point;
    readonly more?: readonly IAutoMovieStagingStatement[];
  },
  work: (timed: ITimed, pieces: readonly IAutoMovieResolvedPieces[]) => Value,
): Value {
  const { law, site = "middle", short = 0, leaves = [0, 0, 0], more = [] } = props;
  const rigOf = (id: string): IAutoMovieRig => createBlockRig({
    id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2,
    sites: [{ id: "middle", frame: TRIAL_ORIGIN }, { id: "side", frame: { ...TRIAL_ORIGIN, position: { x: 0.1, y: 0, z: 0 } } }],
  });
  const goal: IAutoMovieStagingGoal = goalOnPlace("hits", atMoment("hit"), onBody("hand", "middle"), { x: 0, y: 0, z: 0 });
  const x: number = site === "side" ? 0.1 : 0;
  const ways: readonly IAutoMovieStagedCurve[] = [
    lead([0, [x, -3 - short, 0]], [1, [x, -short, 0]], [3, [x, -short, 0]]),
    lead([0, [0, 0, 0]], [1, [0, 0, 0]], [2, leaves], [3, leaves]),
  ];
  const staging = {
    ...TRIAL_SETTING, id: "blow", end: { ...atMoment("begin"), offset: LIFE.end },
    bodies: [placeBody("hand", rigOf("hand")), placeBody("block", rigOf("block"))],
    statements: [
      momentAt("begin", 0), momentAt("hit", 1), momentAt("lands", 2),
      { ...goal, aim: { ...goal.aim, in: onBody("block", site) } as typeof goal.aim },
      ...(law === undefined ? [] : [{
        type: "meeting" as const, id: "meets", location: TRIAL_LOCATION, during: spanOf(atMoment("begin")), a: { bodies: ["hand"] }, b: { bodies: ["block"] }, law,
      }]),
      ...more,
    ],
  };
  return withTimed(staging, (timed) => work(timed, ways.map((place, body) => ({
    body, interval: LIFE, holder: -1, place, attitude: standCurve("attitude", [0, 0, 0, 1], LIFE), coordinates: [], still: new Float64Array(0),
  }))));
}

/** Straight ways between some places at some seconds. */
function lead(...knots: readonly (readonly [second: number, place: Point])[]): IAutoMovieStagedCurve {
  return {
    kind: "place", width: 3, times: Float64Array.from(knots, ([second]) => second),
    coefficients: Float64Array.from(knots.slice(1).flatMap(([second, place], piece) => {
      const [start, from] = knots[piece]!;
      return place.flatMap((value, axis) => [from[axis]!, (value - from[axis]!) / (second - start), 0, 0]);
    })),
  };
}
