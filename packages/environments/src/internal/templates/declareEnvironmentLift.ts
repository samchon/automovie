import type { AutoMovieEnvironmentLayout } from "../../templates/layout/AutoMovieEnvironmentLayout";
import type {
  IAutoMovieEnvironmentCarrier,
  IAutoMovieEnvironmentCarrierStop,
  IAutoMovieEnvironmentCoupling,
} from "@automovie/interface";

import { LIFT_FINISHES } from "./LIFT_FINISHES";
import { AutoMovieEnvironmentFeature } from "../../primitives/AutoMovieEnvironmentFeature";
import { demandOpeningFill } from "./demandOpeningFill";
import { shareModels } from "./shareModels";

/**
 * A free-standing lift: the caller's car on an upright line with a shaft around it, and
 * the caller's doors and call plate at each stop.
 *
 * As in a lift whose car drives the landing doors, each joint of a landing's doors goes
 * with the one at the same place in the list of the car's entrance while the car stands at
 * the stop, and stays shut otherwise.
 *
 * The car keeps the stated gap on every side, and the landing is as wide as the shaft.
 *
 * @param input The stops, the rest state, the clearances, the car and what stands at the
 *   landings.
 */
export function declareEnvironmentLift(
  input: AutoMovieEnvironmentLayout.ILiftProps,
): IAutoMovieEnvironmentCarrier {
  const { stops, rest, gap, landingDepth, build, call, unlocking: zone = UNLOCKING } = input;
  const ways = new Map(
    Object.entries(input.entrances).map(([id, { site, joints = [], doors }]) => [
      id,
      { site, joints, ...(doors && { doors: demandOpeningFill(doors) }) },
    ]),
  );
  const [first = ""] = ways.keys();
  // An entrance that the car has not is told at the stop, with the sites that it has.
  const wayOf = (
    stop: AutoMovieEnvironmentLayout.ILiftStop | undefined,
  ): Omit<AutoMovieEnvironmentLayout.ILiftEntrance, "joints"> & { readonly joints: readonly string[] } => {
    const name: string = (typeof stop === "object" ? stop.entrance : undefined) ?? first;
    return ways.get(name) ?? { site: name, joints: [] };
  };
  const runs: string | undefined = input.runs ?? ways.get(first)?.site;
  const plate = call && {
    ...call,
    id: "call",
    model: AutoMovieEnvironmentFeature.demand({ model: call.model, demand: {
      mount: "mount",
      ...(call.site === undefined ? {} : { sites: { [call.site]: {} } }),
    } }),
  };
  const share = shareModels();
  return {
    type: "carrier",
    way: {
      direction: { x: 0, y: 1, z: 0 },
      before: build.pit ?? 0,
      after: build.overhead ?? 0,
    },
    cars: [
      {
        id: "cab",
        model: AutoMovieEnvironmentFeature.demand({ model: input.car, demand: {
          sites: {
            ...(runs === undefined ? {} : { [runs]: {} }),
            ...Object.fromEntries([...ways.values()].map(({ site }) => [site, { surface: "patch" }])),
          },
          controls: Object.fromEntries(
            [...ways.values()].flatMap(({ joints }) => joints.map((name) => [name, {}])),
          ),
        } }),
        ...(runs === undefined ? {} : { runs }),
        rest: rest.stop,
        open: rest.doors === "open",
        joints: wayOf(stops[rest.stop]).joints,
      },
    ],
    casing: {
      clearance: gap,
      wall: build.wall,
      finish: build.shaft ?? LIFT_FINISHES.shaft,
    },
    stops: Object.entries(stops).map(([id, stop]): IAutoMovieEnvironmentCarrierStop => {
      const { site, doors } = wayOf(stop);
      return {
        id,
        at: typeof stop === "number"
          ? stop
          : stop.anchor === undefined
            ? stop.height
            : stop.anchor,
        site,
        gap,
        landing: {
          depth: landingDepth,
          thickness: build.slab,
          finish: build.landing ?? LIFT_FINISHES.landing,
        },
        ...(doors && { doors: { fill: { ...doors, model: share(doors.model) }, wall: build.wall } }),
        ...(plate && { fittings: [{ ...plate, model: share(plate.model) }] }),
      };
    }),
    couplings: Object.entries(stops).flatMap(([id, stop]): IAutoMovieEnvironmentCoupling[] => {
      const { joints, doors } = wayOf(stop);
      const landing: readonly string[] = doors?.joints ?? [];
      return landing.slice(0, joints.length).map((joint, i) => ({
        type: "sum",
        terms: [
          { coordinate: { thing: ["stops", id, "doors"], joint }, factor: 1 },
          {
            coordinate: { thing: ["stops", id], joint: "cab" },
            factor: -1,
            table: { rows: [{ at: -zone, value: 0 }, { at: -zone / 2, value: 1 }, { at: zone / 2, value: 1 }, { at: zone, value: 0 }] },
            times: { thing: ["cab"], joint: joints[i]! },
          },
        ],
        range: { least: 0, most: 0 },
      }));
    }),
  };
}

/**
 * Metres to either side of a stop within which the doors of a car may move those of the
 * landing with them (EN 81-20:2014, 5.3.8.1).
 */
const UNLOCKING: number = 0.35;
