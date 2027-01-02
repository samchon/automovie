import type { AutoMovieEnvironmentLayout } from "../../templates/layout/AutoMovieEnvironmentLayout";
import type {
  IAutoMovieEnvironmentCarrier,
  IAutoMovieEnvironmentCarrierStop,
  IAutoMovieEnvironmentCoupling,
} from "@automovie/interface";

import { LIFT_FINISHES } from "./LIFT_FINISHES";
import { AutoMovieEnvironmentFeature } from "../../primitives/AutoMovieEnvironmentFeature";
import { demandOpeningFill } from "./demandOpeningFill";
import { AutoMovieEnvironmentTrack } from "../../primitives/AutoMovieEnvironmentTrack";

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
  const { stops, rest, gap, landingDepth, build, call, unlocking: zone } = input;
  const ways = new Map(
    Object.entries(input.entrances).map(([id, { site, joints = [], doors }]) => [
      id,
      { site, joints, ...(doors && { doors: demandOpeningFill(doors) }) },
    ]),
  );
  const [first] = ways.keys();
  const runs: string | undefined = input.runs ?? ways.get(first)?.site;
  const plate = call && {
    ...call,
    id: "call",
    model: call.model && "part" in call.model ? AutoMovieEnvironmentFeature.demand({ model: call.model, demand: {
      mount: "mount",
      ...(call.site === undefined ? {} : { sites: { [call.site]: {} } }),
    } }) : call.model,
  };
  const landings: IAutoMovieEnvironmentCarrierStop[] = [];
  const couplings: IAutoMovieEnvironmentCoupling[] = [];
  for (const [id, stop] of Object.entries(stops)) {
    const entrance = typeof stop === "number" ? first : stop.entrance ?? first;
    const way = ways.get(entrance);
    const doors = way?.doors;
    let at: IAutoMovieEnvironmentCarrierStop["at"];
    if (typeof stop === "number") at = stop;
    else {
      const { anchor } = stop;
      at = anchor === undefined ? stop.height! : anchor;
    }
    landings.push({
      id,
      at,
      type: "entrance",
      entrance,
      gap,
      landing: {
        depth: landingDepth,
        thickness: build.slab,
        finish: build.landing ?? LIFT_FINISHES.landing,
      },
      ...(doors && { doors: { fill: doors, wall: build.wall } }),
      ...(plate && { fittings: [plate] }),
    });
    // Keep an unknown entrance on its stop for diagnosis. Only paired leaves follow the cab.
    const landing = doors?.joints;
    if (!way || !landing) continue;
    for (let i = 0; i < landing.length && i < way.joints.length; ++i) {
      if (!(i in landing)) continue;
      couplings.push({
        type: "sum",
        terms: [
          { coordinate: { thing: ["stops", id, "doors"], joint: landing[i]! }, factor: 1 },
          {
            coordinate: { thing: ["stops", id], joint: "cab" },
            factor: -1,
            table: typeof zone === "number" ? { halfWidth: zone, plateau: 0.5 } : zone,
            times: { thing: ["cab"], joint: way.joints[i]! },
          },
        ],
        range: { least: 0, most: 0 },
      });
    }
  }
  const carrier = AutoMovieEnvironmentTrack.carrier({
    way: {
      direction: { x: 0, y: 1, z: 0 },
      before: build.pit ?? 0,
      after: build.overhead ?? 0,
    },
    cars: [
      {
        id: "cab",
        model: input.car,
        ...(runs === undefined ? {} : { runs }),
        rest: rest.stop,
        open: rest.doors === "open",
        entrances: Object.fromEntries([...ways].map(([name, { site, joints }]) => [name, { site, joints }])),
      },
    ],
    casing: {
      clearance: gap,
      wall: build.wall,
      finish: build.shaft ?? LIFT_FINISHES.shaft,
    },
    stops: landings,
    couplings,
  });
  const cab = carrier.cars[0]!;
  if (!cab.model || !("part" in cab.model)) return carrier;
  const model = AutoMovieEnvironmentFeature.demand({
    model: cab.model,
    demand: {
      sites: {
        ...(runs === undefined ? {} : { [runs]: {} }),
        ...Object.fromEntries([...ways.values()].map(({ site }) => [site, { surface: "patch" }])),
      },
      controls: Object.fromEntries(
        [...ways.values()].flatMap(({ joints }) => joints.map((name) => [name, {}])),
      ),
    },
  });
  return { ...carrier, cars: [{ ...cab, model }] };
}
