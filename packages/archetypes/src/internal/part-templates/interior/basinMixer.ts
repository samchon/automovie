import type { AutoMovieArchetypeMixer } from "../../../models/architecture/interior/AutoMovieArchetypeMixer";
import type { IPartFixture } from "../mechanism/IPartFixture";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { times } from "../mechanism/times";
import { mixerTap } from "./mixerTap";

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
  const contacts = { mouth: "mouth", leverGrip: "leverGrip" } as const;
  return {
    part: mixerTap(
      {
        height: size.tapHeight,
        diameter: size.tapDiameter,
        outlet: size.tapOutlet,
        reach: size.tapReach,
        spoutDiameter: size.spoutDiameter,
        leverWidth: size.leverWidth,
        leverHeight: size.leverHeight,
        leverDepth: size.leverDepth,
        lift: size.leverLift,
      },
      {
        turn: "tap",
        grip: "leverGrip",
        range: [times(-1, size.leverTurn), size.leverTurn],
        material: "brass",
        // An estimate for a hollow single-lever mixer.
        mass: 1.5,
        stream,
      },
    ),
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
