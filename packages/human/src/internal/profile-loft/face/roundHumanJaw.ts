import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

type ISection = (place: number) => AutoMovieVector3Tuple;

/** The round between two places of a section, which has its place and its direction at both. */
interface IHumanJawRound {
  readonly from: number;
  readonly to: number;
  readonly at: ISection;
}

/** One-sided differences in station units, balancing truncation and roundoff. */
const TANGENT: number = Math.sqrt(Number.EPSILON);
/** Two directions whose sine squared is less than this run on without a corner. */
const STRAIGHT: number = 1e-12;

/**
 * Round the border of the jaw between the floor under it and the skin over it.
 *
 * The skin over the border may itself bend sharply, a few millimetres past the end of the floor. A round on that end alone leaves such a
 * bend as an edge. So one circle touches the skin at a place over the border and the floor as far behind the corner of both lines, and
 * replaces all that lies between.
 *
 * @param read Skin of the section by its place.
 * @param reach Place of the border, and the one over it at which the circle touches a skin that stands square to the floor. A skin that
 *   turns less is touched lower.
 * @param floor End of the floor, its direction there, how far back from it the round may begin in millimetres, and the place of the
 *   floor that far back.
 * @returns The round, or none where the skin runs on straight or has no direction.
 */
export function roundHumanJaw(
  read: ISection,
  [over, reach, contact = over]: readonly [border: number, reach: number, contact?: number],
  floor: {
    readonly border: AutoMovieVector3Tuple; readonly way: AutoMovieVector3Tuple;
    readonly room: number; readonly back: (far: number) => number;
  },
): IHumanJawRound | undefined {
  const { border, way } = floor;
  const limit = read(reach);
  const tangent = AutoMovieGeometrySolidVector.sub(read(reach + TANGENT), limit);
  // A circle of one radius touches a corner the nearer to it the less the corner turns, by the tangent of half the turn.
  const bend: number = AutoMovieGeometrySolidVector.dot(way, AutoMovieGeometrySolidVector.unit(tangent) ?? way);
  // At the chin the two contacts are fixed. Only the remaining
  // interval on the flank shortens with the turn of the cheek.
  const to: number = contact + (reach - contact) * Math.min(1, Math.sqrt(Math.max(0, 1 - bend) / Math.max(STRAIGHT, 1 + bend)));
  if (to - over <= TANGENT) return undefined;
  const end = to === reach ? limit : read(to);
  const after = to === reach ? tangent : AutoMovieGeometrySolidVector.sub(read(to + TANGENT), end);
  const out = AutoMovieGeometrySolidVector.unit(after);
  if (!out) return undefined;
  // Both lines cross at a corner. The circle touches them equally far from it.
  const between: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(end, border);
  const cos: number = AutoMovieGeometrySolidVector.dot(way, out);
  const apart: number = 1 - cos * cos;
  const [along, up]: [number, number] = [AutoMovieGeometrySolidVector.dot(between, way), AutoMovieGeometrySolidVector.dot(between, out)];
  const back: number = apart < STRAIGHT ? 0 : ((up - cos * along) - (along - cos * up)) / apart;
  const from: number = floor.back(Math.max(0, Math.min(floor.room, back)));
  const start: AutoMovieVector3Tuple = read(from);
  const before: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(start, read(from - TANGENT));
  const into = AutoMovieGeometrySolidVector.unit(before);
  const chord: number = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(end, start));
  if (!into || chord === 0) return undefined;
  // A cubic with this speed at its ends follows the circle through both contacts.
  const turn: number = Math.max(-1, AutoMovieGeometrySolidVector.dot(into, out));
  const speed: number = 2 * chord / (1 + Math.sqrt((1 + turn) / 2));
  // The place enters and leaves the round as fast as beside it, and never runs back.
  const long: number = to - from;
  const [first, last] = [before, after].map((step) => Math.min(3, AutoMovieGeometrySolidVector.norm(step) / TANGENT * long / speed)) as [number, number];
  return {
    from, to,
    at: (place) => {
      const q: number = (place - from) / long;
      const p: number = 1 - q;
      const t: number = q * (q * (3 - 2 * q) + p * (first * p - last * q));
      const s: number = 1 - t;
      return AutoMovieGeometrySolidVector.combine([
        [s * s * (1 + 2 * t), start],
        [t * t * (1 + 2 * s), end],
        [s * s * t * speed, into],
        [-s * t * t * speed, out],
      ]);
    },
  };
}
