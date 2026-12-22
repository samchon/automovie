import { AutoMovieGeometryPlanarHull, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieVector2,
} from "@automovie/interface";

import { prepareHumanThinPlateSpline } from "../thin-plate-spline/prepareHumanThinPlateSpline";
import type { IHumanGirth } from "./IHumanGirth";
import type { IHumanLoftPreset } from "./IHumanLoftPreset";
import { placeHumanLoftPart } from "./placeHumanLoftPart";

type IMove = (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple;
type IRow = readonly AutoMovieVector3Tuple[];

/**
 * Prepare the map that gives a skin the girths and the face of one person.
 *
 * Every sketch of `preset.girths` is stretched in its own plane until its tape
 * is the person's, and every landmark of `places` moves to the person's. One
 * smooth spline through all of them moves everything between them, so parts
 * that lie on one skin still do.
 *
 * @param person Resolved measures, the ones the person states, and the places
 *   of the landmarks on this person. A stated breadth or depth shapes its level.
 * @param move Way of a drawn point to where the map starts.
 * @returns The new place of a point that `move` has moved.
 */
export function prepareHumanGirthField(
  { parts, girths = [], joints, landmarks }: Pick<IHumanLoftPreset, "parts" | "girths" | "joints" | "landmarks">,
  person: {
    readonly measures: IAutoMovieHumanBodyMeasures;
    readonly given: IAutoMovieHumanBodyAnatomy;
    readonly places?: Partial<IHumanLoftPreset["landmarks"]>;
  },
  move: IMove = (point) => point,
): IMove {
  const source: AutoMovieVector3Tuple[] = [];
  const target: AutoMovieVector3Tuple[] = [];
  const pair = (from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple, mirrored: boolean): void => {
    source.push(V.scale(from, METRES));
    target.push(V.scale(to, METRES));
    if (!mirrored) return;
    source.push(reflect(source.at(-1)!));
    target.push(reflect(target.at(-1)!));
  };

  const placed: Map<string, readonly IRow[]> = new Map();
  const stretches: IMove[] = [];
  for (const girth of girths) {
    const part: IHumanLoftPreset["parts"][string] | undefined = parts[girth.part];
    if (!part) throw new RangeError(`Missing part: ${girth.part}`);
    const rows: readonly IRow[] = placed.get(girth.part) ?? placeHumanLoftPart(part, joints).rows;
    placed.set(girth.part, rows);
    const drawn: IRow = rows[girth.sketch]!;
    const row: IRow = drawn.map(move);
    const stretch: IMove = girth.type === "tape" ? stretchTo(girth, drawn, row, person) : stretches[girth.tape]!;
    stretches.push(stretch);
    const { still } = girth;
    const reach = (points: IRow): number => Math.max(...points.map((point) => V.dot(point, still!)));
    const back: AutoMovieVector3Tuple = still ? V.scale(still, reach(drawn) - reach(row.map(stretch))) : [0, 0, 0];
    for (let k = 0; k < SAMPLES; ++k) {
      const point: AutoMovieVector3Tuple = row[Math.floor(row.length * k / SAMPLES)]!;
      pair(point, V.add(stretch(point), back), !part.symmetric);
    }
  }
  for (const [name, to] of Object.entries(person.places ?? {})) {
    const from: AutoMovieVector3Tuple = landmarks[name as IHumanLoftPreset.Landmark];
    pair(move(from), to, from[0] !== 0);
  }
  if (!source.length) return (point) => point;
  const { map } = prepareHumanThinPlateSpline(source, target, 3);
  return (point) => {
    const [x, y, z] = map(V.scale(point, METRES), [0, 0, 0]);
    return [x! / METRES, y! / METRES, z! / METRES];
  };
}

/** Points that each sketch holds. A stretch of a plane is known from fewer. */
const SAMPLES: number = 8;

/** Millimetres to the third power would leave the spline's system badly scaled. */
const METRES: number = 0.001;

const perimeterOf: (points: readonly IAutoMovieVector2[]) => number =
  AutoMovieGeometryPlanarHull.preparePerimeter("x", "y");

/** Middle of a sketch, its breadth and depth axes, and its points along them. */
function lay(row: IRow): Record<"middle" | "across" | "deep", AutoMovieVector3Tuple> & { flat: IAutoMovieVector2[] } {
  const middle: AutoMovieVector3Tuple = V.scale(V.sum(...row), 1 / row.length);
  const normal: AutoMovieVector3Tuple | null = V.unit(V.sum(...row.map((point, i) =>
    V.cross(V.sub(point, middle), V.sub(row[(i + 1) % row.length]!, middle)))));
  if (!normal) throw new RangeError("A sketch for a tape has no area.");
  // The breadth of a level runs from left to right, and that of a section across a foot too.
  const lead: AutoMovieVector3Tuple = Math.abs(normal[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1];
  const across: AutoMovieVector3Tuple = V.unit(V.combine([[1, lead], [-V.dot(lead, normal), normal]]))!;
  const deep: AutoMovieVector3Tuple = V.cross(normal, across);
  return { middle, across, deep, flat: row.map((point) => {
    const off: AutoMovieVector3Tuple = V.sub(point, middle);
    return { x: V.dot(off, across), y: V.dot(off, deep) };
  }) };
}

/** Stretch the plane of a sketch about its middle until a tape round it reads the measure. */
function stretchTo(
  { measure, girth, sides }: IHumanGirth.ITape, drawn: IRow, row: IRow,
  { measures, given }: Parameters<typeof prepareHumanGirthField>[1],
): IMove {
  const { middle, across, deep, flat } = lay(row);
  const size = (axis: "x" | "y"): number =>
    Math.max(...flat.map((point) => point[axis])) - Math.min(...flat.map((point) => point[axis]));
  const stated: boolean = sides?.some((side) => given[side] !== undefined) ?? false;
  const [wide, tall]: readonly [number, number] =
    sides && stated ? [measures[sides[0]] / size("x"), measures[sides[1]] / size("y")] : [1, 1];
  // The drawn body's tape and the sketch's own differ where the sketch is one part of its level.
  const tape: number =
    girth * perimeterOf(flat.map(({ x, y }) => ({ x: wide * x, y: tall * y }))) / perimeterOf(lay(drawn).flat);
  const [a, b] = [wide * measures[measure] / tape - 1, tall * measures[measure] / tape - 1];
  return (point) => {
    const off: AutoMovieVector3Tuple = V.sub(point, middle);
    return V.combine([[1, point], [a * V.dot(off, across), across], [b * V.dot(off, deep), deep]]);
  };
}

function reflect([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [-x, y, z];
}
