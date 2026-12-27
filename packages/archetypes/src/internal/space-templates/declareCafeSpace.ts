import type {
  IAutoMoviePartCopy,
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { SPACE_QUATERNIONS } from "./SPACE_QUATERNIONS";
import { asPartUse } from "./asPartUse";
import { declareFurnishingPartLeaf } from "./declareFurnishingPartLeaf";
import { spaceFrame } from "./spaceFrame";

/**
 * Compose a cafe room kit as a reusable space and keyed placement set.
 *
 * Places a `counter` along the `-Z` wall facing `+Z` and `tables` keyed dining
 * occurrences (`table-1`..`table-N`) along `+X` with paired chairs at the
 * authored sides (`front`, `back`, `left`, `right`).
 */
export function declareCafeSpace(
  input: AutoMovieArchetypeEnvironmentFurnishing.ICafeSpaceProps,
): IAutoMoviePartSpace {
  const halfDepth: number = input.depth / 2;
  const counterDepth: number = input.counterDepth ?? 0.75;
  const approach: number = input.approach ?? input.aisle;
  const tableWidth: number = input.tableWidth ?? 0.8;
  const tableDepth: number = input.tableDepth ?? 0.8;
  const chairOffset: number = input.chairOffset ?? 0.55;
  const pitch: number = input.pitch ?? tableWidth + input.aisle;
  const seats: readonly ("front" | "back" | "left" | "right")[] =
    input.seats ?? ["front", "back"];

  const counterUse: IAutoMoviePartUse =
    input.counter !== undefined
      ? asPartUse(input.counter)
      : asPartUse(
          declareFurnishingPartLeaf({
            width: input.width,
            height: 1.05,
            depth: counterDepth,
            material: "wood",
            weight: { type: "density", kgPerM3: 550 },
            sites: {
              top: {
                frame: spaceFrame(0, 0.525, 0),
                surface: {
                  type: "rectangle",
                  width: input.width,
                  depth: counterDepth,
                },
              },
            },
          }),
        );
  const tableUse: IAutoMoviePartUse =
    input.table !== undefined
      ? asPartUse(input.table)
      : asPartUse(
          declareFurnishingPartLeaf({
            width: tableWidth,
            height: 0.75,
            depth: tableDepth,
            material: "wood",
            weight: { type: "density", kgPerM3: 550 },
            sites: {
              top: {
                frame: spaceFrame(0, 0.375, 0),
                surface: {
                  type: "rectangle",
                  width: tableWidth,
                  depth: tableDepth,
                },
              },
            },
          }),
        );
  const chairUse: IAutoMoviePartUse =
    input.chair !== undefined
      ? asPartUse(input.chair)
      : asPartUse(
          declareFurnishingPartLeaf({
            width: 0.45,
            height: 0.45,
            depth: 0.45,
            material: "wood",
            weight: { type: "density", kgPerM3: 550 },
            sites: {
              seat: {
                frame: spaceFrame(0, 0.225, 0.225),
                surface: { type: "rectangle", width: 0.45, depth: 0.45 },
              },
            },
          }),
        );

  const rowZ: number = -halfDepth + counterDepth + approach + tableDepth / 2;
  const startX: number = -((input.tables - 1) * pitch) / 2;

  const tableCopies: IAutoMoviePartCopy[] = [];
  const nearCopies: IAutoMoviePartCopy[] = [];
  const farCopies: IAutoMoviePartCopy[] = [];
  const leftCopies: IAutoMoviePartCopy[] = [];
  const rightCopies: IAutoMoviePartCopy[] = [];

  for (let i: number = 0; i < input.tables; i++) {
    const key: string = `table-${i + 1}`;
    const x: number = startX + i * pitch;
    tableCopies.push({ key, frame: spaceFrame(x, 0, rowZ) });
    if (seats.includes("front"))
      nearCopies.push({
        key,
        frame: spaceFrame(
          x,
          0,
          rowZ + tableDepth / 2 + chairOffset,
          SPACE_QUATERNIONS.Y_180,
        ),
      });
    if (seats.includes("back"))
      farCopies.push({
        key,
        frame: spaceFrame(x, 0, rowZ - tableDepth / 2 - chairOffset),
      });
    if (seats.includes("left"))
      leftCopies.push({
        key,
        frame: spaceFrame(
          x + tableWidth / 2 + chairOffset,
          0,
          rowZ,
          SPACE_QUATERNIONS.Y_NEG_90,
        ),
      });
    if (seats.includes("right"))
      rightCopies.push({
        key,
        frame: spaceFrame(
          x - tableWidth / 2 - chairOffset,
          0,
          rowZ,
          SPACE_QUATERNIONS.Y_POS_90,
        ),
      });
  }

  const places: IAutoMoviePartPlacement[] = [
    {
      name: "counter",
      use: counterUse,
      frame: spaceFrame(0, 0, -halfDepth + counterDepth / 2),
    },
    {
      name: "tables",
      use: AutoMovieArchetypePart.repeat(tableUse, tableCopies),
      frame: spaceFrame(0, 0, 0),
    },
  ];
  if (nearCopies.length > 0)
    places.push({
      name: "chairs-near",
      use: AutoMovieArchetypePart.repeat(chairUse, nearCopies),
      frame: spaceFrame(0, 0, 0),
    });
  if (farCopies.length > 0)
    places.push({
      name: "chairs-far",
      use: AutoMovieArchetypePart.repeat(chairUse, farCopies),
      frame: spaceFrame(0, 0, 0),
    });
  if (leftCopies.length > 0)
    places.push({
      name: "chairs-left",
      use: AutoMovieArchetypePart.repeat(chairUse, leftCopies),
      frame: spaceFrame(0, 0, 0),
    });
  if (rightCopies.length > 0)
    places.push({
      name: "chairs-right",
      use: AutoMovieArchetypePart.repeat(chairUse, rightCopies),
      frame: spaceFrame(0, 0, 0),
    });
  if (input.places !== undefined) places.push(...input.places);

  return {
    type: "space",
    id: input.id,
    ...(input.layout === undefined ? {} : { layout: input.layout }),
    places,
    ...(input.openings === undefined ? {} : { openings: input.openings }),
    ...(input.children === undefined ? {} : { children: input.children }),
    ...(input.location === undefined ? {} : { location: input.location }),
  };
}
