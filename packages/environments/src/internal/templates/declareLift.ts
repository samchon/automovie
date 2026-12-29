import type { IAutoMovieEnvironmentCarrier } from "@automovie/interface";

import type { AutoMovieEnvironmentLift } from "../../templates/lift/AutoMovieEnvironmentLift";
import { AutoMovieEnvironmentTrack } from "../../primitives/AutoMovieEnvironmentTrack";

export function declareLift(
  props: AutoMovieEnvironmentLift.IProps,
): IAutoMovieEnvironmentCarrier {
  const { build, entrances, stops, rest, gap, call, unlocking } = props;
  const first: string = Object.keys(entrances)[0] ?? "";
  const entrance = (stop: AutoMovieEnvironmentLift.Stop | undefined): AutoMovieEnvironmentLift.IEntrance => {
    const name: string = typeof stop === "object" ? stop.entrance : first;
    return Object.hasOwn(entrances, name) ? entrances[name]! : { site: name };
  };
  const route = Object.entries(stops).map(([id, stop]) => ({
    id, stop, ...entrance(stop),
  }));
  return AutoMovieEnvironmentTrack.carrier({
    way: { direction: { x: 0, y: 1, z: 0 }, before: build.pit, after: build.overhead },
    cars: [{
      id: "cab", model: props.car, runs: props.runs ?? entrances[first]?.site,
      rest: rest.stop, open: rest.doors === "open", joints: entrance(stops[rest.stop]).joints,
    }],
    casing: { clearance: gap, wall: build.wall, finish: build.shaft },
    stops: route.map(({ id, stop, site, doors }) => ({
      id, site, gap,
      at: typeof stop === "number" ? stop : "height" in stop ? stop.height : stop.anchor,
      landing: { depth: props.landingDepth, thickness: build.slab, finish: build.landing },
      ...(doors && { doors: { fill: doors, wall: build.wall } }),
      ...(call && { fittings: [{ ...call, id: "call" }] }),
    })),
    couplings: route.flatMap(({ id, doors, joints }) =>
      (doors?.joints ?? []).slice(0, joints?.length ?? 0).map((joint, index) => ({
        type: "sum" as const,
        terms: [
          { coordinate: { thing: ["stops", id, "doors"], joint }, factor: 1 },
          {
            coordinate: { thing: ["stops", id], joint: "cab" },
            factor: -1,
            table: { rows: [
              { at: -unlocking, value: 0 }, { at: -unlocking / 2, value: 1 },
              { at: unlocking / 2, value: 1 }, { at: unlocking, value: 0 },
            ] },
            times: { thing: ["cab"], joint: joints![index]! },
          },
        ],
        range: { least: 0, most: 0 },
      }))),
  });
}
