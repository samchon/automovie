import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";
import { AutoMoviePhysicsCordMechanics } from "@automovie/physics";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import { findingsOf } from "../finding-placing/findingsOf";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { tellWay } from "./tellWay";

/**
 * Give the ground that a hanging deck is under the body on the way, for every place of that body.
 *
 * A settled cord has the height under its load only where that load stands. So each height is that of
 * a rest of its own, with the load at that place. The load is put on every point of the cord, where its
 * height can bend, and then in the middle between two places wherever the straight ground between them
 * misses the rest found there by more than the tolerance. A bay is made once and goes on with the ground
 * with which it was checked.
 *
 * Nothing bounds the height between two places or what the motion of the load or a touch of other things adds.
 * That is always told.
 *
 * @param tolerance Metres by which a height may miss.
 * @param findings Gets what the law and the ground say, once for each cause with the greatest miss, and why a
 *   deck has no height.
 * @param work Charged an attempt for each rest, and what the search for that rest charges.
 * @returns No ground where the cord has no rest under the load.
 */
export function settleDeck(
  { id, cord, width, mass }: AutoMovieKinematicsPathLaying.IDeck,
  tolerance: number,
  findings: StagedFinding[],
  work?: IAutoMovieWorkObserver,
): readonly IAutoMovieEnvironmentGroundGeometry[] {
  /** What the law has said by its cause, because every place of the load can meet the same one. */
  const told: Map<string, StagedFinding> = new Map();
  let strays: number = 0;

  /** Rest of the cord while the load stands at a place along it. */
  const settle = (at: number): ISpot | null => {
    work?.debit("attempts");
    const answer: IAutoMovieStagingResult<
      AutoMoviePhysicsCordMechanics.ISettledSpan,
      AutoMoviePhysicsCordMechanics.ISettledSpan | null
    > = AutoMoviePhysicsCordMechanics.settleSpan({
      ...cord,
      // This is the question of a rest. That the load moves is told below, because its speed is not known yet.
      loads: [...cord.loads, { mass, at, speed: 0 }],
    }, work);
    for (const finding of findingsOf(answer)) {
      const cause: string = `${finding.kind}: ${finding.expected}`;
      const before: StagedFinding | undefined = told.get(cause);
      // A refusal ends the search at its place, so only a rest that does not settle can come again. It misses by
      // another distance at each place, and the greatest one stays with its own words.
      if (
        before === undefined ||
        (typeof finding.value === "number" && typeof before.value === "number" && finding.value > before.value)
      )
        told.set(cause, { ...finding, segments: ["course", "onto", ...finding.segments] });
    }
    if (answer.value === null) return null;
    strays = Math.max(strays, answer.value.strays);
    return { at, place: answer.value.places.at(-1)! };
  };
  const refuse = (): readonly IAutoMovieEnvironmentGroundGeometry[] => {
    findings.push(...told.values(), tellWay({
      kind: "uncalculated",
      value: id,
      expected: "A deck with a rest under the weight that moves over it",
      reason: `${id} has no such rest, as the findings beside this one say. The way takes no height from it.`,
      fix: "Correct what these findings name, or state the rise of each piece over the loaded deck.",
    }, ["course", "onto"]));
    return [];
  };

  /** The bays between neighbouring places of the load, in order from the first hold. */
  let bays: IBay[] = [];
  let from: ISpot = { at: 0, place: cord.from };
  for (const [piece, length] of cord.lengths.entries()) {
    const at: number = from.at + length;
    const to: ISpot | null = piece + 1 === cord.lengths.length ? { at, place: cord.to } : settle(at);
    if (to === null) return refuse();
    bays.push({ from, to, deck: null, off: null });
    from = to;
  }

  for (let divided: boolean = true; divided; ) {
    const next: IBay[] = [];
    for (const bay of bays) {
      if (bay.deck !== null) {
        next.push(bay);
        continue;
      }
      const { from: begin, to: end } = bay;
      const deck: IDeckReading = AutoMovieGeometryEnvironment.prepareLoadedDeck({
        entryId: id,
        spaceId: id,
        width,
        nodes: [begin.place, end.place],
      });
      if (bays.length >= MOST_PLACES) {
        next.push({ ...bay, deck });
        continue;
      }
      const middle: ISpot | null = settle((begin.at + end.at) / 2);
      if (middle === null) return refuse();
      const { x, y, z } = middle.place;
      const height: number | undefined = deck.value?.ground({ spaceId: id, x, z })?.height;
      // A bay without a ground has no height, so it is divided as well.
      const off: number = height === undefined ? Infinity : Math.abs(height - y);
      if (off <= tolerance) next.push({ ...bay, deck, off });
      else next.push({ ...bay, to: middle }, { ...bay, from: middle });
    }
    divided = next.length > bays.length;
    bays = next;
  }

  const grounds: readonly IAutoMovieEnvironmentGroundGeometry[] = bays.flatMap(({ deck }) =>
    (deck?.value?.shapes ?? []).flatMap(({ geometry }) => (geometry.kind === "ground" ? [geometry] : [])),
  );
  const bare = bays.flatMap(({ deck, from: begin, to: end }) =>
    deck === null || deck.success ? [] : [{ begin, end, error: deck.errors[0]! }],
  );
  const [first] = bare;
  if (first !== undefined)
    told.set("ground", tellWay({
      kind: "conflict",
      value: id,
      expected: first.error.expected,
      reason: `${id} has no ground on ${bare.length} of its ${bays.length} bays. The first one lies between the places of the load at ${first.begin.at} m and ${first.end.at} m of its cord.`,
      fix: first.error.fix,
    }, ["course", "onto"]));
  if (grounds.length === 0) return refuse();

  findings.push(...told.values());
  if (strays > tolerance)
    findings.push(tellWay({
      kind: "undecided",
      value: strays,
      expected: `Heights within ${tolerance} m`,
      reason: `The heights of ${id} leave out how its cord resists bending. That can move the cord by up to ${strays} m.`,
      fix: "Allow a greater distance, or state a cord that bends more easily.",
    }, ["course", "onto"]));
  const checked: boolean = bays.every(({ off }) => off !== null);
  findings.push(tellWay({
    kind: "undecided",
    value: id,
    expected: "The heights of the deck while something moves over it",
    reason: `${id} is taken as it hangs at rest while the whole ${mass} kg stand on one point of it. ${bays.length - 1} places of that point were found, and the ground is straight between them. ${
      checked
        ? `In the middle between two places it misses the rest there by up to ${Math.max(...bays.map(({ off }) => off!))} m.`
        : `The search ended there, so in the middle between two places it can miss the rest by more than ${tolerance} m.`
    } Nothing bounds the other places between, nor what the motion, separate feet or a touch of other things add.`,
    fix: "Accept the heights at rest, or state the rise of each piece over the moving deck.",
  }, ["course", "onto"]));
  return grounds;
}

/** What Geometry makes of one bay. */
type IDeckReading = ReturnType<typeof AutoMovieGeometryEnvironment.prepareLoadedDeck>;

/** The load at one place of the cord. */
interface ISpot {
  /** Unstretched metres of cord from the first hold. */
  readonly at: number;

  /** Where the load then is in the world. */
  readonly place: IAutoMovieVector3;
}

/** The straight ground between two neighbouring places of the load. */
interface IBay {
  readonly from: ISpot;
  readonly to: ISpot;

  /** Its ground, or `null` before it is made. */
  readonly deck: IDeckReading | null;

  /** Metres by which its ground misses the rest in the middle, or `null` where nobody has looked. */
  readonly off: number | null;
}

/** Most places of the load after which no bay is divided any more. A cord of more points has more. */
const MOST_PLACES: number = 1024;
