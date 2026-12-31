import { atan2Binary64, cosBinary64, hypotBinary64 } from "../binary64/binary64Operations";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { ICoursePin } from "./ICoursePin";
import type { prepareCourseLine } from "./prepareCourseLine";

/**
 * Bound how far the pins of a chain stray from its track between two rows of its travel, metres.
 *
 * Between the rows the middle of the first link moves evenly, every link turns evenly, and each
 * link rides the front pin of the one before it. A quantity whose rate stays within an interval
 * of width `w` over `h` metres of travel misses the straight way between its two ends by at most
 * `w * h / 4`. The rates follow from the track. A pin that moves at the rate `u` takes the next one
 * along at `u * cos(p) / cos(q)`, where `p` and `q` are the angles from the link to the track at its
 * two ends, and the link turns at `(v * sin(q) - u * sin(p)) / link`.
 *
 * The seated pins are the first forward crossings. The bound also shows that no nearer crossing
 * appears between the rows.
 *
 * @returns Takes the metres of travel between two rows and the pins at both. Gives `Infinity` where
 *   the rows lie too far apart to tell, and where a pin jumps between them.
 */
export function boundCourseSpan(
  line: ReturnType<typeof prepareCourseLine>,
  link: number,
): (span: number, from: readonly ICoursePin[], to: readonly ICoursePin[]) => number {
  return (span, from, to) => {
    let ways: IInterval = hull(from[0]!.way, to[0]!.way);
    let rate: IInterval = [1, 1];
    let miss: number = 0;
    for (let i: number = 1; i < from.length; ++i) {
      const [rear, front]: readonly [ICoursePin, ICoursePin] = [from[i - 1]!, from[i]!];
      const across: IInterval = headings(ways);
      const ahead: IInterval = headings([ways[0], ways[1] + link]);
      // On one straight the link only slides.
      if (ahead[0] === ahead[1]) {
        if (i === 1) miss += slideMiss(rate, across, rate, across, span);
        ways = [ways[0] + link, ways[1] + link];
        continue;
      }
      // Any wide enough tube serves, since the rates found in it have to confirm it. The least width
      // is for a front pin that turns back and stands still at one of the rows.
      const guess: number = 2 * span * magnitude(rate) *
        Math.max(1 / 4, turnover(rear, front), turnover(to[i - 1]!, to[i]!));
      const next: IInterval = hull(front.way, to[i]!.way);
      const tube: IInterval = [next[0] - guess, next[1] + guess];
      const moved: number = guess + Math.max(ways[1] - rear.way, rear.way - ways[0]);
      // The chord turns by at most the angle whose own chord is what both ends moved.
      if (moved >= link) return Infinity;
      const lean: number = Math.PI * moved / (2 * link);
      const facing: number = atan2Binary64(front.x - rear.x, front.z - rear.z);
      const beyond: IInterval = headings(tube);
      const p: IInterval = [across[0] - facing - lean, across[1] - facing + lean];
      const q: IInterval = [beyond[0] - facing - lean, beyond[1] - facing + lean];
      const along: IInterval = cosines(q);
      if (along[0] <= 0) return Infinity;
      const carried: IInterval = product(rate, cosines(p));
      const pace: IInterval = [
        carried[0] / along[carried[0] < 0 ? 0 : 1],
        carried[1] / along[carried[1] < 0 ? 1 : 0],
      ];
      // The front pin leaves neither the tube nor its crossing, so the rates above hold throughout.
      if (span * magnitude(pace) > guess || returns(rear, moved, ways[0], tube[1])) return Infinity;
      const [less, more]: readonly [IInterval, IInterval] = [product(rate, sines(p)), product(pace, sines(q))];
      // Metres by which the angle that a link misses moves one of its ends about the other one.
      const swing: number = span * (more[1] - less[0] - (more[0] - less[1])) / 4;
      // The first link turns about its middle, and every other one about its rear pin.
      miss += i === 1 ? slideMiss(rate, across, pace, beyond, span) + swing / 2 : swing;
      ways = [Math.max(tube[0], front.way - span * magnitude(pace)),
        Math.min(tube[1], front.way + span * magnitude(pace))];
      rate = pace;
    }
    return miss + weldDistance(line.way + Math.abs(from[0]!.way) + Math.abs(to.at(-1)!.way));
  };

  /** Directions of the track over an interval of it, radians. */
  function headings([low, high]: IInterval): IInterval {
    let [least, most]: [number, number] = [Infinity, -Infinity];
    visit(low, high, (piece, start, end) => {
      for (const at of [start, end]) {
        const heading: number = headingAt(piece, at);
        least = Math.min(least, heading);
        most = Math.max(most, heading);
      }
    });
    return [least, most];
  }

  /**
   * Whether the track can pass the length of the link and come back before the front pin. Its
   * distance from the rear pin has a greatest place only on an arc, opposite to that pin.
   *
   * @param moved Metres that the rear pin moves at most.
   */
  function returns(rear: ICoursePin, moved: number, low: number, high: number): boolean {
    let found: boolean = false;
    visit(low, high, (piece, start, end) => {
      if (piece.turn === 0) return;
      const side: number = Math.sign(piece.turn);
      const dx: number = piece.x + side * piece.radius * piece.cosine - rear.x;
      const dz: number = piece.z - side * piece.radius * piece.sine - rear.z;
      const apart: number = hypotBinary64(dx, dz);
      if (piece.radius + apart + moved < link) return;
      const slack: number = moved < apart ? Math.PI * moved / (2 * apart) : Math.PI;
      const farthest: number = atan2Binary64(side * dz, -side * dx);
      const [a, b]: IInterval = hull(headingAt(piece, start), headingAt(piece, end));
      found ||= reaches(a - slack, b + slack, farthest);
    });
    return found;
  }

  /** Visit the pieces of an interval of the track with the part of each that lies in it. */
  function visit(low: number, high: number, see: (piece: Piece, start: number, end: number) => void): void {
    let at: number = Math.min(Math.max(low, 0), line.way);
    for (;;) {
      const piece: Piece = line.pieceAt(at);
      const end: number = piece.way + piece.length;
      see(piece, Math.max(at, piece.way), Math.min(Math.max(high, at), end));
      if (end >= high || end >= line.way || end <= at) return;
      at = end;
    }
  }
}

type IInterval = readonly [number, number];

type Piece = ReturnType<ReturnType<typeof prepareCourseLine>["pieceAt"]>;

function headingAt({ way, heading, turn, length }: Piece, at: number): number {
  return (heading + (turn * (at - way)) / length) * Math.PI / 180;
}

/** Rate of the front pin for each metre of the rear one, by size. */
function turnover(rear: ICoursePin, front: ICoursePin): number {
  const [dx, dz]: IInterval = [front.x - rear.x, front.z - rear.z];
  const across: number = Math.abs(dx * rear.sine + dz * rear.cosine);
  const ahead: number = dx * front.sine + dz * front.cosine;
  return ahead > 0 ? across / ahead : Infinity;
}

/** What the middle of a link misses of its way when its two ends go at these rates in these directions. */
function slideMiss(
  rear: IInterval, across: IInterval, front: IInterval, beyond: IInterval, span: number,
): number {
  let square: number = 0;
  for (const part of [sines, cosines]) {
    const [a, b]: readonly [IInterval, IInterval] = [product(rear, part(across)), product(front, part(beyond))];
    square += (a[1] - a[0] + b[1] - b[0]) * (a[1] - a[0] + b[1] - b[0]);
  }
  return span * Math.sqrt(square) / 8;
}

function hull(a: number, b: number): IInterval {
  return a < b ? [a, b] : [b, a];
}

function magnitude([low, high]: IInterval): number {
  return Math.max(Math.abs(low), Math.abs(high));
}

function product(a: IInterval, b: IInterval): IInterval {
  const ends: readonly number[] = [a[0] * b[0], a[0] * b[1], a[1] * b[0], a[1] * b[1]];
  return [Math.min(...ends), Math.max(...ends)];
}

/** Whether an angle or one that is whole turns off lies in an interval, radians. */
function reaches(low: number, high: number, angle: number): boolean {
  const turn: number = 2 * Math.PI;
  return angle + Math.ceil((low - angle) / turn) * turn <= high;
}

function cosines([low, high]: IInterval): IInterval {
  const [a, b]: IInterval = hull(cosBinary64(low), cosBinary64(high));
  return [reaches(low, high, Math.PI) ? -1 : a, reaches(low, high, 0) ? 1 : b];
}

function sines([low, high]: IInterval): IInterval {
  return cosines([low - Math.PI / 2, high - Math.PI / 2]);
}
