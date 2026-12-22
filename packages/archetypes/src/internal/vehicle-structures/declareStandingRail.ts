import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { StandingRailAffordance } from "./StandingRailAffordance";
import { declareBars } from "./declareBars";

const NUMBERS = [1, 2, 3, 4, 5, 6] as const;

/**
 * An overhead rail along the vehicle, hung from the ceiling at its ends, with
 * six straps that swing sideways about it. The rail's height and strap drop are
 * authored; the straps stand `pitch` apart from `first` on.
 */
export function declareStandingRail<D extends string>(rail: {
  x: number;
  start: number;
  end: number;
  height: number;
  ceiling: number;
  first: number;
  pitch: number;
  radius: number;
}): {
  parts: ReturnType<typeof declareBars<D>>;
  joints: IAutoMovieModelJoint<StandingRailAffordance>[];
  sites: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<StandingRailAffordance>,
    D
  >[];
} {
  const { x, start, end, height, ceiling, first, pitch, radius } = rail;
  const STEEL = { color: "#bfc8ce" };
  const DARK = { color: "#2d343a" };
  const grip = height - 0.25;
  const at = (y: number, z: number) => ({ part: null, offset: { x, y, z } });
  const station = (n: number): number => first + (n - 1) * pitch;
  return {
    parts: declareBars<D>([
      {
        id: "overhead-rail",
        radius,
        from: at(height, start),
        to: at(height, end),
        ...STEEL,
      },
      ...[start, end].map((z, index) => ({
        id: `overhead-rail-stay-${index}`,
        radius,
        from: at(height, z),
        to: at(ceiling, z),
        ...STEEL,
      })),
      ...NUMBERS.flatMap((n) => [
        {
          id: `strap-${n}`,
          radius: 0.008,
          from: at(height, station(n)),
          to: at(grip, station(n)),
          ...DARK,
        },
        {
          id: `strap-grip-${n}`,
          radius: 0.0125,
          from: at(grip, station(n) - 0.06),
          to: at(grip, station(n) + 0.06),
          ...DARK,
        },
      ]),
    ]),
    joints: NUMBERS.map((n) => ({
      id: `strapPendulum${n}` as const,
      kind: "hinge",
      at: {
        ...at(height, station(n)),
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: -1, z: 0 } },
      },
      travel: 30,
      reverse: 30,
      carries: [`strap-${n}`, `strap-grip-${n}`],
      rides: null,
    })),
    sites: [
      {
        // The hand closes on the rail from below.
        id: "overheadRail",
        kind: "bar",
        symmetry: "round",
        at: {
          ...at(height, 0.5 * (start + end)),
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: 2 * radius,
        length: end - start,
      },
      ...NUMBERS.map(
        (n) =>
          ({
            id: `strapHandle${n}`,
            kind: "handle",
            symmetry: "round",
            at: {
              ...at(grip, station(n)),
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 0, y: 0, z: 1 },
              },
            },
            rides: `strapPendulum${n}`,
            grip: "power",
            aperture: 0.025,
            length: 0.12,
          }) as const,
      ),
    ],
  };
}
