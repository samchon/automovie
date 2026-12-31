import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import { leastHumanShift } from "../skin-rig/leastHumanShift";
import { HUMAN_FACE_MOTIONS } from "./HUMAN_FACE_MOTIONS";
import { HUMAN_FACE_PLACES } from "./HUMAN_FACE_PLACES";
import type { IHumanFaceMotion } from "./IHumanFaceMotion";
import type { IHumanFacePlace } from "./IHumanFacePlace";
import type { IHumanFaceRegion } from "./IHumanFaceRegion";
import type { IHumanFaceSideStations } from "./IHumanFaceSideStations";
import type { IHumanFaceStations } from "./IHumanFaceStations";
import { centreHumanLip } from "./centreHumanLip";
import { prepareHumanFaceSystems } from "./prepareHumanFaceSystems";
import { sideHumanFaceStations } from "./sideHumanFaceStations";

/**
 * Move the skin of a person's face as its muscles do, one target for each channel.
 *
 * The places of `HUMAN_FACE_PLACES` are found on this face by its own stations. Each motion states
 * how far some of them go, in distances between this person's eyes, and one smooth field through
 * these shifts moves the skin between them and dies out round them. A vertex keeps the part of the
 * shift that `mobility` leaves it.
 *
 * The lips touch without being joined, so a distance across the mouth would tie them together. A
 * fourth coordinate parts them: it grows from the corners of the mouth to its middle, one way for the
 * upper lip and the other way for the lower one, and dies out towards the nose and the chin.
 *
 * Calculated: one small system of equations for each ordered set of places, a row for each place. Nothing is
 * iterated.
 *
 * @reference H. Wendland, "Piecewise polynomial, positive definite and compactly supported radial
 *   functions of minimal degree", Adv. Comput. Math. 4, 1995, 389-396, doi:10.1007/BF02123482: the
 *   field of the shifts, whose system always has a solution in up to five dimensions.
 *
 * @param input The skin of the head, the positions of the whole skin in metres, the stations of the
 *   face, what each vertex of the region keeps of a shift, 0 to 1, and the greatest error of a point
 *   that is allowed, metres.
 * @param notes Hears of each motion whose places are not all apart on this face. Places that are one
 *   move together by the mean of their shifts.
 * @returns The shifts of each channel, named by it, by rising vertex.
 */
export function moveHumanFaceSkin({ region, positions, stations, mobility, accuracy }: {
  readonly region: IHumanFaceRegion;
  readonly positions: ArrayLike<number>;
  readonly stations: IHumanFaceStations;
  readonly mobility: Float64Array;
  readonly accuracy: number;
}, notes: IAutoMovieConstructionDiagnostic[]): IAutoMovieMeshMorphTarget[] {
  const leastShift: number = leastHumanShift(accuracy);
  const sides: Readonly<Record<1 | -1, IHumanFaceSideStations>> = {
    1: sideHumanFaceStations(stations, 1),
    [-1]: sideHumanFaceStations(stations, -1),
  };
  const unit: number = AutoMovieGeometrySolidVector.distance(sides[1].globe, mirror(sides[-1].globe));
  const reach: number = REACH * unit;
  const { vertices, lips }: IHumanFaceRegion = region;
  const points: Float64Array = new Float64Array(4 * vertices.length);
  // An immobile vertex cannot supply a depth. For positive accuracy its shift
  // is also absent from every target, so no motion needs its coordinates.
  const mobile: number[] = [];
  vertices.forEach((v: number, row: number): void => {
    if (mobility[row] !== 0) mobile.push(row);
    else if (leastShift > 0) return;
    const at: AutoMovieVector3Tuple = [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!];
    points.set([...at, part(at, lips[row]!)], 4 * row);
  });

  const active = leastShift > 0 ? mobile : Array.from(vertices.keys());

  /** The fourth coordinate, half the reach of the field in the middle of a lip. */
  function part([, y, z]: AutoMovieVector3Tuple, lip: number): number {
    const { stomion, subnasale, sublabiale }: IHumanFaceSideStations = sides[1];
    const end: number = lip > 0 ? subnasale[1] : sublabiale[1];
    return lip * 0.5 * reach * centreHumanLip(Math.abs(z), sides[1], LIP) *
      AutoMovieGeometryUnitStepOperations.smoothstepBetween(end, stomion[1], y);
  }

  const known: Map<string, ICentre> = new Map();
  // All motions of this face share the same points and reach. Each resolved
  // place contributes one sparse column, even when used in several motions.
  const columns: Map<ICentre, IColumn> = new Map();
  const field: Float64Array = new Float64Array(3 * vertices.length);
  // At zero tolerance even a row outside all columns must be emitted.
  const touched = leastShift > 0 ? new Uint32Array(Math.ceil(vertices.length / 32)) : undefined;
  const words: number[] = [];
  const reachSq: number = reach * reach;
  const invReach: number = 1 / reach;
  function near(at: ArrayLike<number>, row: number, centre: ICentre): number {
    const o: number = 4 * row;
    const dx: number = at[o]! - centre[0];
    const dy: number = at[o + 1]! - centre[1];
    const dz: number = at[o + 2]! - centre[2];
    const dw: number = at[o + 3]! - centre[3];
    const d2: number = dx * dx + dy * dy + dz * dz + dw * dw;
    if (d2 >= reachSq) return 0;
    const d: number = Math.sqrt(d2) * invReach;
    const u: number = 1 - d;
    const u2: number = u * u;
    return u2 * u2 * u * (5 * d + 1);
  }
  const system = prepareHumanFaceSystems(near);
  function column(centre: ICentre): IColumn {
    const found: IColumn | undefined = columns.get(centre);
    if (found) return found;
    const rows: number[] = [];
    const shares: number[] = [];
    for (const row of active) {
      const share: number = near(points, row, centre);
      if (share === 0) continue;
      rows.push(row);
      shares.push(share);
    }
    const result: IColumn = {
      rows: Int32Array.from(rows),
      shares: Float64Array.from(shares),
    };
    columns.set(centre, result);
    return result;
  }
  /** A place with the depth of the skin's vertex nearest to it. */
  function find(name: keyof typeof HUMAN_FACE_PLACES, side: 1 | -1): ICentre {
    const place: IHumanFacePlace = HUMAN_FACE_PLACES[name];
    const key: string = `${name} ${side}`;
    const found: ICentre | undefined = known.get(key);
    if (found !== undefined) return found;
    const at: AutoMovieVector3Tuple = [0, 0, 0];
    for (
      const [station, share] of
      Object.entries(place.of) as [keyof IHumanFaceSideStations, number][]
    )
      for (let k: number = 0; k < 3; ++k)
        at[k]! += share * sides[side][station][k]!;
    for (let k: number = 0; k < 3; ++k) at[k]! += unit * (place.by?.[k] ?? 0);
    at[2] *= side;
    let nearestSq: number = Infinity;
    let depth: number = at[0];
    const ax: number = at[0];
    const ay: number = at[1];
    const az: number = at[2];
    const lipFilter: number | undefined = place.lip;
    for (let mi: number = 0; mi < mobile.length; ++mi) {
      const n: number = mobile[mi]!;
      if (lipFilter !== undefined && lips[n] !== lipFilter) continue;
      const o: number = 4 * n;
      const dx: number = points[o]! - ax;
      const dy: number = points[o + 1]! - ay;
      const dz: number = points[o + 2]! - az;
      const d2: number = dx * dx + dy * dy + dz * dz;
      if (d2 >= nearestSq) continue;
      nearestSq = d2;
      depth = points[o]!;
    }
    const centre: ICentre = [
      depth,
      at[1],
      at[2],
      part([depth, at[1], at[2]], place.lip ?? 0),
    ];
    known.set(key, centre);
    return centre;
  }

  /** Whether a place lies on the median plane, where both sides are one. */
  function single(name: keyof typeof HUMAN_FACE_PLACES): boolean {
    const place: IHumanFacePlace = HUMAN_FACE_PLACES[name];
    return (place.by?.[2] ?? 0) === 0 &&
      Object.keys(place.of).every((station): boolean => MEDIAN.has(station as keyof IHumanFaceSideStations));
  }

  /** One field through the shifts of some places, written as a target. */
  function move(
    name: string,
    stated: readonly IStated[],
  ): IAutoMovieMeshMorphTarget {
    const groups: IGroup[] = [];
    for (const one of stated) {
      const centre: ICentre = find(one.place, one.side);
      const same: IGroup | undefined = groups.find((group: IGroup): boolean =>
        AutoMovieGeometryMath.hypot(
          centre[0] - group.centre[0], centre[1] - group.centre[1],
          centre[2] - group.centre[2], centre[3] - group.centre[3],
        ) < leastShift);
      if (same === undefined) groups.push({ centre, stated: [one] });
      else same.stated.push(one);
    }
    for (const { stated: met } of groups)
      if (met.length > 1) notes.push({
        node: name,
        contract: "the places of a motion lie apart",
        detail: `${met.map(({ place }): string => place).join(" and ")} are one place on this face, which moves by the mean of their shifts.`,
      });
    const centres: ICentre[] = groups.map(({ centre }): ICentre => centre);
    const solve = system(centres);
    // The system of places that lie apart always has a solution.
    const pulls: number[][] = [0, 1, 2].map((k: number): number[] =>
      solve(groups.map(({ stated: met }): number =>
        unit * met.reduce((sum: number, { shift }): number => sum + shift[k]!, 0) / met.length)),
    );
    const moved: number[] = [];
    const shifts: number[] = [];
    centres.forEach((centre: ICentre, n: number): void => {
      const { rows, shares }: IColumn = column(centre);
      for (let i: number = 0; i < rows.length; ++i) {
        const row: number = rows[i]!;
        if (touched) {
          const word = row >>> 5;
          if (!touched[word]) words.push(word);
          touched[word]! |= 1 << (row & 31);
        }
        const offset: number = 3 * row;
        const share: number = shares[i]!;
        field[offset]! += share * pulls[0]![n]!;
        field[offset + 1]! += share * pulls[1]![n]!;
        field[offset + 2]! += share * pulls[2]![n]!;
      }
    });
    function emit(row: number): void {
      const scale: number = mobility[row]!;
      const offset: number = 3 * row;
      const x: number = field[offset]! * scale;
      const y: number = field[offset + 1]! * scale;
      const z: number = field[offset + 2]! * scale;
      // Only active rows can have been written, including subthreshold ones.
      field[offset] = 0;
      field[offset + 1] = 0;
      field[offset + 2] = 0;
      if (AutoMovieGeometryMath.hypot(x, y, z) < leastShift) return;
      moved.push(vertices[row]!);
      shifts.push(x, y, z);
    }
    if (!touched) {
      for (const row of active) emit(row);
    } else {
      // A column is ordered, but its union with the preceding columns
      // need not be. Visit occupied words, then their low bits first.
      words.sort((a, b) => a - b);
      for (const word of words) {
        let mask: number = touched[word]!;
        touched[word] = 0;
        while (mask) {
          emit(32 * word + 31 - Math.clz32(mask & -mask));
          mask &= mask - 1;
        }
      }
      words.length = 0;
    }
    return { name, indices: moved, positions: shifts, normals: null };
  }

  return Object.entries(HUMAN_FACE_MOTIONS).flatMap((
    [name, motion],
  ): IAutoMovieMeshMorphTarget[] => {
    if (motion.sides !== "each") {
      const all: readonly IStated[] = [
        ...state(motion.shifts, 1),
        ...state(motion.shifts, -1).filter(({ place }) => !single(place)),
      ];
      // One side states the same places, so its field is a part of the whole one: its own shifts,
      // half of those between the sides, and none across.
      const part = (side: 1 | -1): readonly IStated[] => all.map((
        one: IStated,
      ): IStated => {
        const share: number = single(one.place) ? 0.5 : one.side === side ? 1 : 0;
        const [x, y, z]: AutoMovieVector3Tuple = one.shift;
        return { ...one, shift: [share * x, share * y, share * z] };
      });
      return [
        move(name, all),
        ...(motion.sides === "both" ? [move(`${name}Right`, part(1)), move(`${name}Left`, part(-1))] : []),
      ];
    }
    return ([[1, "Right"], [-1, "Left"]] as const).map((
      [side, suffix],
    ): IAutoMovieMeshMorphTarget =>
      move(`${name}${suffix}`, [
        ...state(motion.shifts, side),
        ...state(motion.across ?? {}, side === 1 ? -1 : 1),
      ]));
  });
}

/** A place forward, up and to the right, and its way off the line between the lips, metres. */
type ICentre = readonly [number, number, number, number];

interface IColumn {
  readonly rows: Int32Array;
  readonly shares: Float64Array;
}

/** The places of a motion that are one on this face. */
interface IGroup {
  readonly centre: ICentre;
  readonly stated: IStated[];
}

/** A place on one side of the face and its shift in the figure's frame. */
interface IStated {
  readonly place: keyof typeof HUMAN_FACE_PLACES;
  readonly side: 1 | -1;
  readonly shift: AutoMovieVector3Tuple;
}

function state(shifts: IHumanFaceMotion.IShifts, side: 1 | -1): IStated[] {
  return (Object.entries(shifts) as [IStated["place"], AutoMovieVector3Tuple][]).map(
    ([place, [forward, up, out]]): IStated => ({
      place,
      side,
      shift: [forward, up, side * out],
    }),
  );
}

function mirror([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [x, y, -z];
}

/**
 * How far from a place its shift reaches, in distances between the eyes.
 *
 * Derived: with the shifts. Of reaches from 0.5 to 1.6, 0.7 and 0.9 leave the least of the measured
 * motions with the same places, and 0.9 asks for the fewest of them.
 */
const REACH: number = 0.9;

/**
 * The lips are wholly parted up to this share of the way from the middle to the corner of the mouth.
 *
 * Own: about where the two red parts begin to taper.
 */
const LIP: number = 0.6;

/** The stations on the median plane. */
const MEDIAN: ReadonlySet<keyof IHumanFaceSideStations> = new Set([
  "nasion", "pronasale", "subnasale", "stomion", "labraleInferius", "sublabiale", "pogonion", "menton",
] as const);
