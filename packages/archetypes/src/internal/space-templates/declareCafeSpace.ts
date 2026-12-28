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
import { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { SPACE_QUATERNIONS } from "./SPACE_QUATERNIONS";
import { asPartUse } from "./asPartUse";
import { refuseRoomGroup } from "./refuseRoomGroup";
import { spaceFrame } from "./spaceFrame";

/**
 * Compose a cafe room kit as a reusable space and keyed placement set.
 *
 * Places a `counter` along the `-Z` wall facing `+Z` and `tables` keyed dining
 * occurrences (`table-1`..`table-N`) along `+X` with paired chairs at the
 * authored sides (`front`, `back`, `left`, `right`). A count that cannot stand
 * leaves the dining groups out and keeps the rest.
 */
export function declareCafeSpace(
  input: AutoMovieArchetypeEnvironmentFurnishing.ICafeSpaceProps,
): IAutoMovieResult<IAutoMoviePartSpace, IAutoMovieArchetypeError> {
  const count: number = input.tables;
  const refused: IAutoMovieArchetypeError | null = refuseRoomGroup(
    { archetype: "cafeSpace", id: input.id },
    "tables",
    count,
  );
  const counterDepth: number = input.counterDepth ?? 0.75;
  const counterUse: IAutoMoviePartUse =
    input.counter !== undefined
      ? asPartUse(input.counter)
      : asPartUse(
          AutoMovieArchetypeTable.part({
            kind: "counter",
            length: input.width,
            depth: counterDepth,
          }),
        );

  const value: IAutoMoviePartSpace = {
    type: "space",
    id: input.id,
    ...(input.layout === undefined ? {} : { layout: input.layout }),
    places: [
      {
        name: "counter",
        use: counterUse,
        frame: spaceFrame(0, 0, -input.depth / 2 + counterDepth / 2),
      },
      ...(refused === null ? layTables(input, count, counterDepth) : []),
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

function layTables(
  input: AutoMovieArchetypeEnvironmentFurnishing.ICafeSpaceProps,
  count: number,
  counterDepth: number,
): readonly IAutoMoviePartPlacement[] {
  const halfDepth: number = input.depth / 2;
  const approach: number = input.approach ?? input.aisle;
  const tableWidth: number = input.tableWidth ?? 0.8;
  const tableDepth: number = input.tableDepth ?? 0.8;
  const chairOffset: number = input.chairOffset ?? 0.55;
  const pitch: number = input.pitch ?? tableWidth + input.aisle;
  const seats: readonly ("front" | "back" | "left" | "right")[] =
    input.seats ?? ["front", "back"];
  let front = false;
  let back = false;
  let left = false;
  let right = false;
  for (const side of seats) {
    if (side === "front") front = true;
    else if (side === "back") back = true;
    else if (side === "left") left = true;
    else if (side === "right") right = true;
  }

  const tableUse: IAutoMoviePartUse =
    input.table !== undefined
      ? asPartUse(input.table)
      : asPartUse(
          AutoMovieArchetypeTable.part({
            kind: "dining",
            length: tableWidth,
            depth: tableDepth,
          }),
        );
  const chairUse: IAutoMoviePartUse =
    input.chair !== undefined
      ? asPartUse(input.chair)
      : asPartUse(AutoMovieArchetypeSeat.part({ kind: "dining" }));

  const rowZ: number = -halfDepth + counterDepth + approach + tableDepth / 2;
  const startX: number = -((count - 1) * pitch) / 2;
  const nearZ = rowZ + tableDepth / 2 + chairOffset;
  const farZ = rowZ - tableDepth / 2 - chairOffset;

  const tableCopies: IAutoMoviePartCopy[] = [];
  const nearCopies: IAutoMoviePartCopy[] = [];
  const farCopies: IAutoMoviePartCopy[] = [];
  const leftCopies: IAutoMoviePartCopy[] = [];
  const rightCopies: IAutoMoviePartCopy[] = [];

  for (let i: number = 0; i < count; i++) {
    const key: string = `table-${i + 1}`;
    const x: number = startX + i * pitch;
    tableCopies.push({ key, frame: spaceFrame(x, 0, rowZ) });
    if (front)
      nearCopies.push({
        key,
        frame: spaceFrame(
          x,
          0,
          nearZ,
          SPACE_QUATERNIONS.Y_180,
        ),
      });
    if (back)
      farCopies.push({
        key,
        frame: spaceFrame(x, 0, farZ),
      });
    if (left)
      leftCopies.push({
        key,
        frame: spaceFrame(
          x + tableWidth / 2 + chairOffset,
          0,
          rowZ,
          SPACE_QUATERNIONS.Y_NEG_90,
        ),
      });
    if (right)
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
  return places;
}
