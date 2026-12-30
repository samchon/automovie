import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import type { ShipFittings } from "./ShipFittings";
import { benchStations } from "./benchStations";
import { declareOar } from "./declareOar";

/**
 * An oared ship's benches along both sides of the passage, and before each an
 * oar in a lock on the deck's edge.
 *
 * @param benches How many benches stand along each side.
 * @param colors The ship's colours.
 * @param build How the ship is built.
 */
export function declareShipOars(
  benches: number,
  colors: Readonly<Record<AutoMovieArchetypeScenicShip.Colored, string>>,
  { benchSupport }: AutoMovieArchetypeScenicShip.IBuild,
): ShipFittings & {
  /** Where the rail's posts stand clear of the oars. */
  posts: Expr[];
} {
  const own = (dimension: Dimension): Expr => quantity<Dimension>(dimension);
  const deck: Expr = own("freeboard");
  // Over the edge that the rail's posts stand on.
  const edge: Expr = difference<Dimension>(
    scaled<Dimension>(0.5, own("beam")),
    own("railRadius"),
  );
  // A bench stands before the middle of its oar's handle.
  const seat: Expr = difference<Dimension>(
    edge,
    difference<Dimension>(
      own("oarInboard"),
      scaled<Dimension>(0.5, own("gripLength")),
    ),
  );
  type Scoped = Dimension | "{bench}" | "{bench.half}";
  const z = benchStations<Dimension>(own("benchFirst"), own("benchPitch"));
  // A rower faces aft, so the lock stands astern of the bench.
  const lockOf = (z: Expr): Expr =>
    difference<Dimension>(
      z,
      sum<Dimension>(scaled<Dimension>(0.5, own("benchDepth")), own("lockAft")),
    );
  // One row of either side, its bench's middle at the start of the course.
  const rows = (
    [
      ["port", 1],
      ["starboard", -1],
    ] as const
  ).map(([side, sign]) => ({
    side,
    x: scaled<Dimension>(sign, seat),
    oar: declareOar<string, Dimension>({
      name: side,
      sign,
      ids: {
        sweep: `oarSweep-${side}-`,
        dip: `oarDip-${side}-`,
        feather: `oarFeather-${side}-`,
        handle: `oar-${side}-`,
        tip: `oarTip-${side}-`,
      },
      colors,
      rise: own("lock"),
      about: (up, fore) => ({
        part: null,
        axes: "model",
        offset: {
          x: scaled<Dimension>(sign, edge),
          y: sum<Dimension>(sum<Dimension>(deck, own("lock")), up),
          z: sum<Dimension>(lockOf(0), fore),
        },
      }),
    }),
  }));
  const seats = declareBoxes<Dimension>(
    rows.flatMap(({ side, x }) => [
      {
        id: `bench-${side}`,
        size: [own("benchWidth"), own("benchBoard"), own("benchDepth")] as const,
        on: { part: null, offset: { x, y: sum<Dimension>(deck, own("benchHeight")) } },
        by: { y: "max" as const },
        color: colors.benches,
        surface: "wood" as const,
      },
      {
        id: `bench-support-${side}`,
        size: [
          scaled<Dimension>(benchSupport.width, own("benchWidth")),
          difference<Dimension>(own("benchHeight"), own("benchBoard")),
          scaled<Dimension>(benchSupport.depth, own("benchDepth")),
        ] as const,
        on: { part: `bench-${side}`, align: { y: "min" as const } },
        by: { y: "max" as const },
        color: colors.supports,
        surface: "wood" as const,
      },
    ]),
  );
  const posts = (key: string, station: IAutoMovieModelDeclaration.IBind<number, Scoped>) => {
    const parts = declareBars<Scoped>(rows.map(({ side, x: _seat }, index) => {
      const x = scaled<Dimension>(index === 0 ? 1 : -1, edge);
      return {
        id: `post-${side}-${key}`,
        radius: own("railRadius"),
        color: colors.rail,
        from: { part: null, offset: { x, y: deck, z: station } },
        to: { part: null, offset: { x, y: sum<Dimension>(deck, own("railHeight")), z: station } },
      };
    }));
    return { parts, fitParts: { 0: parts.map(({ id }) => id) } };
  };
  const count = { name: "benches", value: benches, least: 1, reason: "Rowers sit on a bench." };
  const between = sum<Scoped>(z, sum<Dimension>(lockOf(0), scaled<Dimension>(0.5, own("benchPitch"))));
  return {
    groups: [
      {
        index: "bench", count,
        each: {
          ...posts("{bench.next}", between),
          symmetries: {
            sides: {
              parts: sidesAlike(["rower", "oar", "oarTip", "oarSweep", "oarDip", "oarFeather"].map(
                (role) => [`${role}-port-{bench}`, `${role}-starboard-{bench}`] as const,
              ))[0]!.parts,
            },
          },
          places: {
            "bench-port": [{ part: null, offset: { z } }],
            "bench-starboard": [{ part: null, offset: { z } }],
          },
        },
      },
      { index: "end", count, first: 1, atLast: posts("{end.next}", scaled<Dimension>(0.5, own("straight"))) },
    ],
    parts: [...seats.parts, ...rows.flatMap(({ oar }) => oar.parts)],
    fits: rows.flatMap(({ oar }) => oar.fits),
    connections: [...seats.connections, ...rows.flatMap(({ oar }) => oar.connections)],
    repeats: rows.map(({ side, oar }) => ({
      parts: [`bench-${side}`, `bench-support-${side}`, ...oar.parts.map((
        { id },
      ) => id)],
      course: { type: "places", places: [] },
      joints: oar.joints,
      sites: touching([
        sitting({
          id: `rower-${side}-`,
          at: {
            part: `bench-${side}`,
            align: { y: "max" as const, z: "min" as const },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
          },
          width: own("benchWidth"),
          depth: own("benchDepth"),
        }),
        ...oar.sites,
      ]),
    })),
    // The shank stands in the deck, the saddle over it, and every oar clears the rails.
    relations: [
      {
        type: "apart",
        things: rows.map(({ side }) => `lock-${side}-saddle`),
        from: ["hull-topsides"],
      },
      {
        type: "apart",
        things: rows.map(({ side }) => `oar-${side}`),
        from: ["rail-starboard", "rail-port-aft", "rail-port-fore"],
      },
    ],
    posts: [scaled<Dimension>(-0.5, own("straight"))],
  };
}
type Dimension = AutoMovieArchetypeScenicShip.Dimension;

type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;
