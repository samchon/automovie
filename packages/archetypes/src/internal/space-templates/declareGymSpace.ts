import type {
  IAutoMovieArchetypeError,
  IAutoMoviePartCopy,
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBench } from "../../models/gym/AutoMovieArchetypeBench";
import { AutoMovieArchetypeDumbbell } from "../../models/gym/AutoMovieArchetypeDumbbell";
import { asPartUse } from "./asPartUse";
import { refuseRoomGroup } from "./refuseRoomGroup";
import { spaceFrame } from "./spaceFrame";

/**
 * Compose a gym free-weight room kit as a reusable space and keyed placement set.
 *
 * Each keyed station (`station-1`..`station-N`) pairs one `bench` (facing `+Z`,
 * exposing `seat`) with `dumbbell-left` (`+X`) and `dumbbell-right` (`-X`,
 * exposing `grip`) spaced by `reach` and separated across stations by `aisle`.
 * A count that cannot stand leaves the stations out and keeps the rest.
 */
export function declareGymSpace(
  input: AutoMovieArchetypeEnvironmentFurnishing.IGymSpaceProps,
): IAutoMovieResult<IAutoMoviePartSpace, IAutoMovieArchetypeError> {
  const count: number = input.stations;
  const refused: IAutoMovieArchetypeError | null = refuseRoomGroup(
    { archetype: "gymSpace", id: input.id },
    "stations",
    count,
  );
  const value: IAutoMoviePartSpace = {
    type: "space",
    id: input.id,
    ...(input.layout === undefined ? {} : { layout: input.layout }),
    places: [
      ...(refused === null ? layStations(input, count) : []),
      ...(input.places ?? []),
    ],
    ...(input.openings === undefined ? {} : { openings: input.openings }),
    ...(input.children === undefined ? {} : { children: input.children }),
    ...(input.location === undefined ? {} : { location: input.location }),
  };
  return refused === null
    ? { success: true, value }
    : { success: false, value, errors: [refused] };
}

function layStations(
  input: AutoMovieArchetypeEnvironmentFurnishing.IGymSpaceProps,
  count: number,
): readonly IAutoMoviePartPlacement[] {
  const benchWidth: number = input.benchWidth ?? 0.35;
  const benchLength: number = input.benchLength ?? 1.25;
  const reach: number = input.reach ?? 0.35;
  const pitch: number = input.pitch ?? benchWidth + 2 * reach + input.aisle;

  const benchUse: IAutoMoviePartUse =
    input.bench !== undefined
      ? asPartUse(input.bench)
      : asPartUse(
          AutoMovieArchetypeBench.part({
            width: benchWidth,
            length: benchLength,
          }),
        );
  const dumbbellUse: IAutoMoviePartUse =
    input.dumbbell !== undefined
      ? asPartUse(input.dumbbell)
      : asPartUse(AutoMovieArchetypeDumbbell.part());

  const startX: number = -((count - 1) * pitch) / 2;
  const sideOffset: number = benchWidth / 2 + reach;
  const benchCopies: IAutoMoviePartCopy[] = [];
  const leftCopies: IAutoMoviePartCopy[] = [];
  const rightCopies: IAutoMoviePartCopy[] = [];

  for (let i: number = 0; i < count; i++) {
    const key: string = `station-${i + 1}`;
    const x: number = startX + i * pitch;
    benchCopies.push({ key, frame: spaceFrame(x, 0, 0) });
    leftCopies.push({ key, frame: spaceFrame(x + sideOffset, 0, 0) });
    rightCopies.push({ key, frame: spaceFrame(x - sideOffset, 0, 0) });
  }

  return [
    {
      name: "bench",
      use: AutoMovieArchetypePart.repeat(benchUse, benchCopies),
      frame: spaceFrame(0, 0, 0),
    },
    {
      name: "dumbbell-left",
      use: AutoMovieArchetypePart.repeat(dumbbellUse, leftCopies),
      frame: spaceFrame(0, 0, 0),
    },
    {
      name: "dumbbell-right",
      use: AutoMovieArchetypePart.repeat(dumbbellUse, rightCopies),
      frame: spaceFrame(0, 0, 0),
    },
  ];
}
