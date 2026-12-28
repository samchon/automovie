import type { AutoMovieArchetypeScenicShip as ScenicShip } from "../../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import type { ShipSize } from "./ShipSize";

/**
 * A ship's hull under and over the water, ruled between five stations, and the rail along the edge
 * of its deck, open at the boarding gap on the port side.
 *
 * @param built What the hull is built of.
 * @param size The sizes of the ship.
 * @param counted The lengths by which the rail's posts are counted, metres.
 * @param stands Where posts stand along the straight of the deck between oars. Absent, they stand
 *   at equal steps of at most `postSpacing`.
 */
export function shipHull(
  built: ScenicShip.IForm["built"],
  size: ShipSize,
  counted: Readonly<Record<"straight" | "gate" | "postSpacing", number>>,
  stands?: readonly PartMeasure[],
): Readonly<Record<string, IPartSolid>> {
  const { length, draft, freeboard, railRadius, railHeight } = size;
  const { straight, gate, postSpacing } = counted;
  const material = built === "steel" ? "steel" : "oak";
  const half = (width: ScenicShip.Dimension): PartMeasure => times(0.5, size[width]);
  const stern: PartMeasure = times(-0.5, length);
  const stem: PartMeasure = times(0.5, length);
  // Each station with its half widths at the bottom, the water and the deck.
  const stations = [
    [stern, half("stemWidth"), half("runWidth"), half("sternWidth")],
    [-0.5 * straight, half("stemWidth"), half("quarterBeam"), half("beam")],
    [0, half("keelWidth"), half("waterline"), half("beam")],
    [0.5 * straight, half("stemWidth"), half("quarterBeam"), half("beam")],
    [stem, half("stemWidth"), half("stemWidth"), half("stemWidth")],
  ] as const;
  const ring = (
    z: PartMeasure,
    low: PartMeasure,
    lower: PartMeasure,
    high: PartMeasure,
    upper: PartMeasure,
  ) => [
    { x: times(-1, lower), y: low, z },
    { x: times(-1, upper), y: high, z },
    { x: upper, y: high, z },
    { x: lower, y: low, z },
  ];

  // The rail and its posts stand on the very edge of the deck, wholly inboard.
  const edge = (width: ScenicShip.Dimension): PartMeasure => minus(half(width), railRadius);
  const rail: PartMeasure = plus(freeboard, railHeight);
  const run = (sign: -1 | 1, places: readonly (readonly [PartMeasure, PartMeasure])[]): IPartSolid => ({
    ...BY_VOLUME,
    material,
    at: [0, 0, 0],
    shape: {
      type: "path",
      radius: railRadius,
      points: places.map(([x, z]) => ({ x: times(sign, x), y: rail, z })),
    },
  });
  const steps = (from: number, to: number): readonly number[] => {
    const bays: number = Math.ceil((to - from) / postSpacing);
    return Array.from({ length: bays + 1 }, (_, post) => from + ((to - from) * post) / bays);
  };
  const posts = (sign: -1 | 1, along: readonly PartMeasure[]): IPartSolid => {
    const copies: Record<string, PartPoint> = {
      stern: [times(sign, edge("sternWidth")), freeboard, stern],
      stem: [times(sign, edge("stemWidth")), freeboard, stem],
    };
    along.forEach((z, post) => {
      copies[`${post}`] = [times(sign, edge("beam")), freeboard, z];
    });
    return tubeSolid(material, [railRadius, 0], railHeight, [0, 0, 0], { ...BY_VOLUME, copies });
  };
  const ends = {
    stern: [edge("sternWidth"), stern],
    aft: [edge("beam"), -0.5 * straight],
    gateAft: [edge("beam"), -0.5 * gate],
    gateFore: [edge("beam"), 0.5 * gate],
    fore: [edge("beam"), 0.5 * straight],
    stem: [edge("stemWidth"), stem],
  } as const;
  return {
    bottom: {
      ...BY_VOLUME,
      material,
      at: [0, 0, 0],
      shape: {
        type: "loft",
        outer: stations.map(([z, bottom, water]) => ring(z, times(-1, draft), bottom, 0, water)),
      },
    },
    topsides: {
      ...BY_VOLUME,
      material,
      at: [0, 0, 0],
      shape: {
        type: "loft",
        outer: stations.map(([z, , water, deck]) => ring(z, 0, water, freeboard, deck)),
      },
    },
    starboardRail: run(-1, [ends.stern, ends.aft, ends.fore, ends.stem]),
    portAftRail: run(1, [ends.stern, ends.aft, ends.gateAft]),
    portForeRail: run(1, [ends.gateFore, ends.fore, ends.stem]),
    sternRail: barSolid(
      material,
      [railRadius, 0],
      [times(-1, edge("sternWidth")), rail, stern],
      [edge("sternWidth"), rail, stern],
      BY_VOLUME,
    ),
    starboardPost: posts(-1, stands ?? steps(-0.5 * straight, 0.5 * straight)),
    portPost: posts(
      1,
      stands === undefined
        ? [...steps(-0.5 * straight, -0.5 * gate), ...steps(0.5 * gate, 0.5 * straight)]
        : [...stands, -0.5 * gate, 0.5 * gate],
    ),
  };
}
