import { AutoMovieArchetypeMixer } from "../../../models/architecture/interior/AutoMovieArchetypeMixer";
import type { IPartFixture } from "../mechanism/IPartFixture";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";

/**
 * The mixer behind a bowl, whose lever turns as far to either side.
 *
 * @param size The mixer's sizes under the names that a basin gives them.
 * @param at Its place on the deck.
 * @param stream The water that runs from it. Absent, none does.
 */
export function basinMixer(
  size: Readonly<
    Record<
      | "tapHeight"
      | "tapDiameter"
      | "tapOutlet"
      | "tapReach"
      | "spoutDiameter"
      | "leverWidth"
      | "leverHeight"
      | "leverDepth"
      | "leverLift"
      | "leverTurn",
      PartMeasure
    >
  >,
  at: PartPoint,
  stream: AutoMovieArchetypeMixer.IStream | undefined,
): IPartFixture {
  const contacts = { mouth: "mouth", leverGrip: "grip" } as const;
  return {
    part: AutoMovieArchetypeMixer.compose({
      bodyHeight: size.tapHeight,
      bodyDiameter: size.tapDiameter,
      outletHeight: size.tapOutlet,
      spoutReach: size.tapReach,
      spoutDiameter: size.spoutDiameter,
      leverWidth: size.leverWidth,
      leverHeight: size.leverHeight,
      leverDepth: size.leverDepth,
      leverLift: size.leverLift,
      leverTurn: size.leverTurn,
      stream,
    }),
    by: { at },
    controls: {
      tap: "tap",
      lift: "lift",
      ...(stream === undefined ? {} : { pouring: "pouring" }),
    },
    sites: contacts,
    ports: contacts,
  };
}
