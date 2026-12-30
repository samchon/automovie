import type {
  IAutoMoviePopulationLayoutGrid,
  IAutoMoviePopulationLayoutPath,
  IAutoMoviePopulationLayoutScatter,
  IAutoMoviePopulationPlacement,
} from "@automovie/interface";

import { shareGroundRules } from "../environment-runtime/shareGroundRules";
import type { IPopulationCourse } from "./IPopulationCourse";
import type { IPopulationPreparedLayouts } from "./IPopulationPreparedLayouts";
import { gridPlaces } from "./gridPlaces";
import { populationCourse } from "./populationCourse";
import { preparePopulationFrame } from "./preparePopulationFrame";
import { prepareScatter } from "./prepareScatter";
import { strewPlace } from "./strewPlace";

type Region = ReturnType<typeof strewPlace>;
type Scatter = NonNullable<ReturnType<typeof prepareScatter>>;

interface ILayoutReaders extends IPopulationPreparedLayouts {
  readonly places: ReadonlyMap<IAutoMoviePopulationLayoutScatter["over"], Region>;
  readonly scatters: ReadonlyMap<IAutoMoviePopulationLayoutScatter, ReadonlyMap<number, Scatter>>;
}

/** Prepare the layout readers used together for one population. */
export function createPreparedLayouts(
  population?: Pick<IAutoMoviePopulationPlacement, "anchor" | "facingDeg" | "routes">,
): ILayoutReaders {
  const places = new Map<IAutoMoviePopulationLayoutScatter["over"], Region>();
  const regions = new Map<IAutoMoviePopulationLayoutScatter, Region>();
  const scatters = new Map<IAutoMoviePopulationLayoutScatter, Map<number, Scatter>>();
  let grids: Map<IAutoMoviePopulationLayoutGrid, number[] | null> | undefined;
  function grid(layout: IAutoMoviePopulationLayoutGrid): readonly number[] | null {
    const known = grids?.get(layout);
    if (known !== undefined) return known;
    const base: number[] | null = gridPlaces(layout, true);
    (grids ??= new Map()).set(layout, base);
    return base;
  }
  function region(layout: IAutoMoviePopulationLayoutScatter): Region {
    const known: Region | undefined = regions.get(layout);
    if (known !== undefined) return known;
    const { over } = layout;
    let place: Region | undefined = places.get(over);
    if (place === undefined) {
      place = strewPlace(over);
      places.set(over, place);
    }
    regions.set(layout, place);
    return place;
  }
  function scatter(layout: IAutoMoviePopulationLayoutScatter, seed: number): Scatter | null {
    if (layout.apart === undefined) return prepareScatter(layout, seed, region(layout));
    let seeds: Map<number, Scatter> | undefined = scatters.get(layout);
    const known: Scatter | undefined = seeds?.get(seed);
    if (known !== undefined) return known;
    const sampler: Scatter | null = prepareScatter(layout, seed, region(layout));
    if (sampler === null) return null;
    if (seeds === undefined) scatters.set(layout, (seeds = new Map()));
    seeds.set(seed, sampler);
    return sampler;
  }
  let ground: ReturnType<typeof shareGroundRules> | undefined;
  const tables: ILayoutReaders = {
    grid, region, scatter, places, scatters,
    height: (rule) => (ground ??= shareGroundRules())(rule).height,
  };
  if (population === undefined) return tables;
  const frame = preparePopulationFrame(population);
  const routes = population.routes ?? [];
  type Along = IAutoMoviePopulationLayoutPath["along"];
  let courses: Map<Along | string, IPopulationCourse | null> | undefined;
  function course(along: Along): IPopulationCourse | null {
    const key: Along | string = "route" in along ? along.route : along;
    const known: IPopulationCourse | null | undefined = courses?.get(key);
    if (known !== undefined) return known;
    const path: IPopulationCourse | null = populationCourse(along, routes, frame.local);
    // The same station supplies the position, lateral offset and heading.
    // Retain only this witness, never the positions of every member.
    let previous: number | undefined;
    let station: ReturnType<IPopulationCourse["at"]> | undefined;
    const reader: IPopulationCourse | null = path === null ? null : {
      length: path.length,
      closed: path.closed,
      at: (distance) => {
        if (station === undefined || !Object.is(previous, distance)) {
          station = path.at(distance);
          previous = distance;
        }
        return station;
      },
    };
    (courses ??= new Map()).set(key, reader);
    return reader;
  }
  return { ...tables, frame, course };
}
