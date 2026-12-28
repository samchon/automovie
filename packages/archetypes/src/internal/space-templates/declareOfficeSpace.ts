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
import { AutoMovieArchetypeBookcase } from "../../models/furniture/AutoMovieArchetypeBookcase";
import { AutoMovieArchetypeDrawerUnit } from "../../models/furniture/AutoMovieArchetypeDrawerUnit";
import { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { SPACE_QUATERNIONS } from "./SPACE_QUATERNIONS";
import { asPartUse } from "./asPartUse";
import { refuseRoomGroup } from "./refuseRoomGroup";
import { spaceFrame } from "./spaceFrame";

/**
 * Compose an office room kit as a reusable space and keyed placement set.
 *
 * Places `filing` along the `-X` wall, `bookcase` along the `+X` wall, and
 * keyed workstation groups (`desk-1`..`desk-N`) each pairing one `desk` with a
 * facing `chair`. A count that cannot stand leaves the workstations out and
 * keeps the rest.
 */
export function declareOfficeSpace(
  input: AutoMovieArchetypeEnvironmentFurnishing.IOfficeSpaceProps,
): IAutoMovieResult<IAutoMoviePartSpace, IAutoMovieArchetypeError> {
  const count: number = input.desks;
  const refused: IAutoMovieArchetypeError | null = refuseRoomGroup(
    { archetype: "officeSpace", id: input.id },
    "desks",
    count,
  );
  const halfWidth: number = input.width / 2;
  const filingDepth: number = input.filingDepth ?? 0.55;
  const bookcaseDepth: number = input.bookcaseDepth ?? 0.35;

  const filingUse: IAutoMoviePartUse =
    input.filing !== undefined
      ? asPartUse(input.filing)
      : asPartUse(
          AutoMovieArchetypeDrawerUnit.part({
            kind: "filingCabinet",
            depth: filingDepth,
          }),
        );
  const bookcaseUse: IAutoMoviePartUse =
    input.bookcase !== undefined
      ? asPartUse(input.bookcase)
      : asPartUse(AutoMovieArchetypeBookcase.part({ depth: bookcaseDepth }));

  const value: IAutoMoviePartSpace = {
    type: "space",
    id: input.id,
    ...(input.layout === undefined ? {} : { layout: input.layout }),
    places: [
      {
        name: "filing",
        use: filingUse,
        frame: spaceFrame(
          -halfWidth + filingDepth / 2,
          0,
          0,
          SPACE_QUATERNIONS.Y_POS_90,
        ),
      },
      {
        name: "bookcase",
        use: bookcaseUse,
        frame: spaceFrame(
          halfWidth - bookcaseDepth / 2,
          0,
          0,
          SPACE_QUATERNIONS.Y_NEG_90,
        ),
      },
      ...(refused === null ? layWorkstations(input, count) : []),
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

function layWorkstations(
  input: AutoMovieArchetypeEnvironmentFurnishing.IOfficeSpaceProps,
  count: number,
): readonly IAutoMoviePartPlacement[] {
  const deskWidth: number = input.deskWidth ?? 1.4;
  const deskDepth: number = input.deskDepth ?? 0.75;
  const chairOffset: number = input.chairOffset ?? 0.6;
  const pitch: number = input.pitch ?? deskDepth + chairOffset + input.aisle;

  const deskUse: IAutoMoviePartUse =
    input.desk !== undefined
      ? asPartUse(input.desk)
      : asPartUse(
          AutoMovieArchetypeTable.part({
            kind: "desk",
            length: deskWidth,
            depth: deskDepth,
          }),
        );
  const chairUse: IAutoMoviePartUse =
    input.chair !== undefined
      ? asPartUse(input.chair)
      : asPartUse(AutoMovieArchetypeSeat.part({ kind: "office" }));

  const startZ: number = -((count - 1) * pitch) / 2;
  const deskCopies: IAutoMoviePartCopy[] = [];
  const chairCopies: IAutoMoviePartCopy[] = [];

  for (let i: number = 0; i < count; i++) {
    const key: string = `desk-${i + 1}`;
    const z: number = startZ + i * pitch;
    deskCopies.push({ key, frame: spaceFrame(0, 0, z) });
    chairCopies.push({
      key,
      frame: spaceFrame(
        0,
        0,
        z + deskDepth / 2 + chairOffset,
        SPACE_QUATERNIONS.Y_180,
      ),
    });
  }

  return [
    {
      name: "desks",
      use: AutoMovieArchetypePart.repeat(deskUse, deskCopies),
      frame: spaceFrame(0, 0, 0),
    },
    {
      name: "chairs",
      use: AutoMovieArchetypePart.repeat(chairUse, chairCopies),
      frame: spaceFrame(0, 0, 0),
    },
  ];
}
