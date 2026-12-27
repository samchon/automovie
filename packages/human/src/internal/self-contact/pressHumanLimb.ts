import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanFoldedLimb } from "./IHumanFoldedLimb";

/** Sections along the contact that tell how far a limb is pressed. */
const SECTIONS: number = 8;
/** Own: a point goes back by at most this times its own way from the hinge, so the skin at the sides of the joint stays. */
const FREE: number = 2;
/** Least share of a way along the normal that leads into the section. The limbs meet above twice 30 degrees of bend. */
const LEAN: number = 0.5;
/** Flesh goes aside up to half a round section. What is pressed beyond it goes along the limb. */
const HALF: number = Math.PI / 2;

/**
 * Press one limb flat where a hinge folds it onto the other one.
 *
 * Both limbs meet in the plane that halves the angle of the hinge. What a round section has beyond
 * that plane is laid on it from the middle to both sides in the order round the limb, so no face turns
 * over. The flesh goes aside: the section grows broader by as much as keeps its girth.
 *
 * @param points Points of the limb in the pose, three numbers each.
 * @param stays How far each point has to stay on its own side of the plane.
 * @returns The shift of each point, or null where nothing is pressed.
 */
export function pressHumanLimb(
  points: Float64Array, { joint, axis, along, inward, normal }: IHumanFoldedLimb, stays: Float64Array,
): Float64Array | null {
  const count: number = stays.length;
  const [depths, stations, sides, heights]: Float64Array[] = [0, 1, 2, 3].map(
    () => new Float64Array(count),
  );
  const lean: number = Math.max(LEAN, -V.dot(normal, inward));
  const slope: number = V.dot(along, normal);
  const across: AutoMovieVector3Tuple = V.cross(axis, normal);
  /** Along the plane, from the hinge to where the limbs meet. */
  const open: AutoMovieVector3Tuple = V.dot(across, V.add(inward, along)) < 0
    ? V.scale(across, -1)
    : across;
  let [least, most]: [number, number] = [Infinity, -Infinity];
  for (let i: number = 0; i < count; ++i) {
    const way: AutoMovieVector3Tuple = [
      points[3 * i]! - joint[0],
      points[3 * i + 1]! - joint[1],
      points[3 * i + 2]! - joint[2],
    ];
    stations![i] = V.dot(way, along);
    sides![i] = V.dot(way, axis);
    heights![i] = V.dot(way, inward);
    const depth: number = Math.min(
      stays[i]! - V.dot(way, normal),
      FREE * V.dot(way, open),
    );
    if (depth <= 0) continue;
    depths![i] = depth;
    least = Math.min(least, stations![i]!);
    // The contact goes on to where the limb comes out of the plane, which may lie between two rows of points.
    most = Math.max(most, stations![i]! + depth / slope);
  }
  most = Math.min(most, stations!.reduce((a, b) => Math.max(a, b), -Infinity));
  if (most <= least) return null;

  const width: number = (most - least) / SECTIONS;
  const bounds: { low: number; high: number; top: number; depth: number }[] =
    Array.from({ length: SECTIONS }, () => ({
      low: Infinity,
      high: -Infinity,
      top: -Infinity,
      depth: 0,
    }));
  for (let i: number = 0; i < count; ++i) {
    if (stations![i]! < least || stations![i]! > most) continue;
    const k: number = Math.min(
      SECTIONS - 1,
      Math.floor((stations![i]! - least) / width),
    );
    const own = bounds[k]!;
    own.low = Math.min(own.low, sides![i]!);
    own.high = Math.max(own.high, sides![i]!);
    own.top = Math.max(own.top, heights![i]!);
    // Along the limb it comes out of the plane, so the depth is read at the middle of the section.
    if (depths![i]! > 0)
      own.depth =
        Math.max(own.depth, depths![i]! + (stations![i]! - least - (k + 0.5) * width) * slope);
  }
  const pressed: readonly ISection[] = bounds.flatMap(
    ({ low, high, top, depth }, k): ISection[] => {
      const radius: number = (high - low) / 2;
      if (radius <= 0) return [];
      const flat: number = AutoMovieGeometryMath.acos(
        Math.max(-1, 1 - depth / lean / radius),
      );
      return [
        {
          station: least + (k + 0.5) * width,
          middle: (low + high) / 2,
          height: top - radius,
          radius,
          flat,
          wider: widen(Math.min(flat, HALF)),
        },
      ];
    },
  );
  if (pressed.length === 0) return null;
  // The contact runs out at both ends.
  const [first, last]: [ISection, ISection] = [pressed[0]!, pressed.at(-1)!];
  const sections: readonly ISection[] = [
    { ...first, station: least - width / 2, flat: 0, wider: 0 },
    ...pressed,
    { ...last, station: most + width / 2, flat: 0, wider: 0 },
  ];

  const shifts: Float64Array = new Float64Array(3 * count);
  for (let i: number = 0; i < count; ++i) {
    const station: number = stations![i]!;
    const depth: number = depths![i]!;
    const next: number = sections.findIndex((one) => one.station > station);
    let aside: number = 0;
    if (next > 0) {
      const [a, b]: [ISection, ISection] = [
        sections[next - 1]!,
        sections[next]!,
      ];
      const t: number = (station - a.station) / (b.station - a.station);
      const mix = (key: keyof ISection): number => a[key] +
        t * (b[key] -
        a[key]);
      const [side, radius, flat]: [number, number, number] = [
        sides![i]! - mix("middle"),
        mix("radius"),
        mix("flat"),
      ];
      const turn: number = AutoMovieGeometryMath.atan2(
        side,
        heights![i]! - mix("height"),
      );
      aside = mix("wider") * side;
      if (Math.abs(turn) < flat)
        aside +=
          radius * (turn / flat * AutoMovieGeometryMath.sin(flat) -
          AutoMovieGeometryMath.sin(turn));
    }
    for (let k: number = 0; k < 3; ++k)
      shifts[3 * i +
      k] = depth * normal[k]! + aside * axis[k]!;
  }
  return shifts;
}

/** Share by which a round section grows broader, so that its girth stays when it is cut flat over this angle to each side. */
function widen(flat: number): number {
  const [sine, cosine]: [number, number] = [
    AutoMovieGeometryMath.sin(flat),
    AutoMovieGeometryMath.cos(flat),
  ];
  return 2 * (flat - sine) / (2 * sine + Math.PI - flat - sine * cosine);
}

/** One section of the pressed limb, millimetres or metres as its points are. */
interface ISection {
  readonly station: number;
  /** Middle beside the bone and towards the other limb. */
  readonly middle: number;
  readonly height: number;
  readonly radius: number;
  /** Angle to each side over which it lies flat. */
  readonly flat: number;
  readonly wider: number;
}
