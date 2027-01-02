import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMotionKeys,
  AutoMovieGeometryMotionSampling,
  AutoMovieGeometrySkinKeys,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieSkinTrack,
  IAutoMovieStagedBody,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsSkinKeys } from "../../services/AutoMovieKinematicsSkinKeys";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import { pointsAt } from "../staged-motion/pointsAt";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { IDrawnRig } from "./IDrawnRig";
import type { ISkinFold } from "./ISkinFold";
import type { ISkinReaches } from "./ISkinReaches";
import type { ISkinSteps } from "./ISkinSteps";
import { boundMissRounding } from "./boundMissRounding";
import { cutSkinMotion } from "./cutSkinMotion";
import { cutSkinSteps } from "./cutSkinSteps";
import { holdsBetween } from "./holdsBetween";
import { limitSkinMiss } from "./limitSkinMiss";
import { linkWay } from "./linkWay";
import { listSkinFolds } from "./listSkinFolds";
import { listUnprovenPictures } from "./listUnprovenPictures";
import { measureSkinReaches } from "./measureSkinReaches";
import { prepareDrawnRig } from "./prepareDrawnRig";
import { sharesSurface } from "./sharesSurface";

const PRODUCER: string = "AutoMovieKinematicsSkinKeys.choose";

/** The share of its lever that a small fold may miss at most, so that a lid is as exact as a hip. */
const LEVER_SHARE: number = 1 / 50;

/**
 * Solve the skins of one body over an interval and keep the surfaces between which the straight
 * blend stays as near as the picture can show.
 *
 * The poses are read once for each picture. The choice of keys solves only those that it needs.
 * A picture left open by the selector is counted and told as unproven before any blend is
 * delivered; the measured points of a failed line stay as keys so no comparison is lost.
 */
export function chooseSkinKeys(
  { motion: whole, body: number, model, prepared, interval, pictures: requested }: AutoMovieKinematicsSkinKeys.IProps,
): IAutoMovieStagingResult<readonly IAutoMovieSkinTrack[], readonly IAutoMovieSkinTrack[]> {
  if (!pointsAt(number, whole.bodies.length))
    return answerWith<readonly IAutoMovieSkinTrack[]>([], [
      stagedFinding(PRODUCER, {
        kind: "reference",
        segments: ["body"],
        value: number,
        expected: `The number of one of ${whole.bodies.length} bodies`,
        reason: `The motion has no body with the number ${number}. No skin is solved.`,
        fix: "Name a body that the motion has.",
      }),
    ]);
  // Requested pictures need only the outgoing pose at those times.
  const motion: IAutoMovieStagedMotion = requested !== undefined || isAlreadyCut(whole, number, interval)
    ? whole
    : cutSkinMotion(whole, number, interval);
  const body: IAutoMovieStagedBody = motion.bodies[requested === undefined ? 0 : number]!;
  const { rig, coordinates, still } = body;
  const { poser, skins, lost } = prepared ??
    AutoMovieGeometrySkinKeys.prepareModel(model);
  const findings: StagedFinding[] = lost.map((part) =>
    stagedFinding(PRODUCER, {
      kind: "missing",
      segments: ["model", "parts", part],
      value: null,
      expected: poser
        ? "Links of the rig of the model for all joints of the skin"
        : "The rig of the model",
      reason: poser
        ? `The skin of "${part}" follows a link that the rig of its model does not have. It is drawn as it rests.`
        : `The model of ${body.id} has no rig, so the skin of "${part}" is drawn as it rests.`,
      fix: poser ? "Name links that the rig has." : "Give the model its rig.",
    }),
  );
  if (!model.rig || skins.length === 0)
    return answerWith<readonly IAutoMovieSkinTrack[]>([], findings);
  const drawn: IDrawnRig = prepareDrawnRig(rig, model.rig);
  const { links, coordinates: own } = drawn.poser.rig;
  const linkNumbers: ReadonlyMap<string, number> = new Map(
    links.map(({ id }, index) => [id, index]),
  );
  const activeCurves: IActiveCurve[] = [];
  for (let coordinate: number = 0; coordinate < coordinates.length; ++coordinate) {
    const curveIndex: number = coordinates[coordinate]!;
    if (curveIndex >= 0) {
      const curve: IAutoMovieStagedCurve | undefined = motion.curves[curveIndex];
      if (curve !== undefined) activeCurves.push({ coordinate, curve });
    }
  }
  const stated: boolean = activeCurves.length > 0;
  // A held value may be written as many pieces. Equal ends alone
  // cannot rule out a fold between them or a rise on a later pass.
  const constant: boolean = requested === undefined && activeCurves.every(({ curve }) =>
    !(curve.repeats?.rise[0]) &&
    (curve.terminal === undefined || curve.times.at(-1) === interval.end || Object.is(curve.terminal[0], curve.coefficients[0])) &&
    curve.coefficients.every(
      (value, index) => value === (index % 4 === 0 ? curve.coefficients[0] : 0),
    ),
  );
  const parts: readonly IPictures[] = requested === undefined
    ? cutSkinSteps({
        motion, body: 0, interval, longest: AutoMovieGeometryMotionSampling.FRAME_STEP,
      }).map(readPictures)
    : [...new Set(requested)].filter((second) =>
        second >= interval.start && second <= interval.end &&
        body.exists.some(({ start, end }) => start <= second && second <= end))
      .sort((a, b) => a - b)
      .map((second) => readPictures({ start: second, end: second, count: 0 }));
  const tracks: readonly IAutoMovieSkinTrack[] = skins.flatMap((skin) => {
    const track: IAutoMovieSkinTrack = solve(skin);
    return skin.split?.(track) ?? [track];
  });
  return answerWith<readonly IAutoMovieSkinTrack[]>(
    tracks.filter(({ keys }) => keys.length > 0),
    findings,
  );

  function solve(skin: AutoMovieGeometrySkinKeys.ISkin): IAutoMovieSkinTrack {
    const { reach } = skin;
    let movers: readonly IActiveCurve[] | undefined;
    let latest: ISolve | undefined;
    let ended: ISolve | undefined;
    // Exact pictures need no blend limits, fold signals or vertex error scan.
    if (requested !== undefined) return { part: skin.part, reach, keys: parts.map(exposure) };
    const { mesh, rest, reads } = skin;
    const levers: ISkinReaches = measureSkinReaches(mesh, rest);
    const linkOf = (id: string): number => linkNumbers.get(id)!;
    const most: number = sizeOf(mesh.positions) *
      AutoMovieGeometrySkinKeys.SIZE_SHARE;
    const limits: Float64Array = limitSkinMiss(mesh, levers, (lever) =>
      Math.min(most, lever * LEVER_SHARE),
    );
    const miss = AutoMovieGeometrySkinKeys.prepareMiss(
      reach,
      limits.length,
      limits,
    );

    /** The numbers of both rigs that move this skin. The others must not ask for a solve. */
    const leading: readonly number[] = turning(
      rig,
      listSkinFolds(
        mesh,
        levers,
        (id) => drawn.carriers[linkOf(id)]!,
        (link) => rig.links[link]!.parent,
      ),
      new Set(),
    );
    const following: readonly number[] = turning(
      drawn.poser.rig,
      listSkinFolds(mesh, levers, linkOf, (link) => links[link]!.parent),
      new Set(reads),
    );

    // A change of rate can retrace the preceding part. Index its solves by
    // one moving guide, then check every declared input before sharing.
    // Keep no earlier part and never use a repeated pose to infer a hold.
    let previousPart: Map<number, ISolve> | undefined;
    let currentPart: Map<number, ISolve> | undefined;
    /** Pictures left open by the selector because the moving span was not proven. */
    const unproven: number[] = [];
    const keys: readonly IAutoMovieSkinTrack.IKey[] = parts.flatMap((part, index) => {
      previousPart = currentPart;
      currentPart = index + 1 < parts.length && skin.depends !== undefined &&
        (leading.length > 0 || following.length > 0) ? new Map() : undefined;
      return splitHolds(part);
    });
    if (unproven.length > 0)
      findings.push(stagedFinding(PRODUCER, {
        kind: "undecided",
        severity: "warning",
        segments: ["model", "parts", skin.part],
        value: unproven.length,
        expected: "A solved surface, or one that nothing moves, at every picture",
        reason: `Between ${unproven[0]!} and ${unproven.at(-1)!} s the blend of "${skin.part}" is not proven at ${unproven.length} pictures; the blend between moving pictures remains undecided.`,
        fix: "Supply the actual exposure seconds as pictures to prepare their surfaces directly.",
      }));
    return { part: skin.part, reach, keys };

    /** Prove an interval between requested pictures without adding a picture or sampling the gap. */
    function exposure(part: IPictures, index: number): IAutoMovieSkinTrack.IKey {
      const picture = part.pictureAt(0);
      const { second, posed } = picture;
      const surface = skin.shade(posed, solveAt(posed).surface);
      const next = parts[index + 1];
      if (skin.depends !== undefined && next &&
        body.exists.some((life) => life.start <= second && next.end <= life.end)) {
        movers ??= listMovers(skin);
        if (holdsPose(movers, picture, next.pictureAt(0)))
          return { second, surface, heldUntil: next.end };
      }
      return { second, surface };
    }

    /**
     * A smooth stop needs no jump in value or velocity. Keep the ends of a
     * constant run where a neighbouring picture moves. Equal pictures only
     * suggest a run. Every intervening coefficient must confirm the hold.
     */
    function splitHolds(part: IPictures): readonly IAutoMovieSkinTrack.IKey[] {
      const { count, pictureAt } = part;
      if (count < 2 || skin.depends === undefined) return choose(part);
      movers ??= listMovers(skin);
      if (movers.length === 0) return choose(part);
      const cuts = [0];
      const held = new Set<number>();
      let first = 0;
      for (let next = 1; next <= count + 1; ++next) {
        const from = pictureAt(first);
        if (next <= count) {
          const to = pictureAt(next);
          if (from.values === to.values || movers.every(({ coordinate }) =>
            Object.is(from.values[coordinate], to.values[coordinate]))) continue;
        }
        const last = next - 1;
        if (last > first && (first > 0 || last < count) && holdsPose(movers, from, pictureAt(last))) {
          held.add(first);
          if (first > 0) cuts.push(first);
          if (last < count) cuts.push(last);
        }
        first = next;
      }
      if (cuts.length === 1) return choose(part);
      cuts.push(count);
      return cuts.slice(1).flatMap((last, index) => {
        const offset = cuts[index]!;
        // The coefficients already cover the interior. No signals or
        // fractional poses are needed there, only the two boundary keys.
        const steps = held.has(offset) ? 1 : last - offset;
        const selected = choose({
          count: steps, end: pictureAt(last).second, pictureAt: (pose) => pictureAt(offset + pose * ((last - offset) / steps)),
        });
        // Both sides read the same pose. The outgoing key carries the hold.
        return last === count ? selected : selected.slice(0, -1);
      });
    }

    /** Choose the keys of an interval without a jump, read from inside of it. */
    function choose(
      { count, end, pictureAt }: IPictures,
    ): readonly IAutoMovieSkinTrack.IKey[] {
      // A body that stands has one surface.
      if (count === 0) {
        const { second, posed } = pictureAt(0);
        return [{
          second,
          ...(skin.depends !== undefined && end > second && { heldUntil: end }),
          surface: skin.shade(posed, solveAt(posed).surface),
        }];
      }
      // Turns count in radians, so that a turn and a slide weigh alike.
      const poses: readonly Float64Array[] = Array.from(
        { length: count + 1 },
        (_, pose) => {
          const { values, posed } = pictureAt(pose);
          const numbers = new Float64Array(leading.length + following.length);
          let at = 0;
          for (const one of leading) numbers[at++] = scaled(rig.coordinates[one]!, values[one]!);
          for (const one of following) numbers[at++] = scaled(own[one]!, posed.values[one]!);
          return numbers;
        },
      );
      // A fold, a touch or a driven shape can come and go between two solved pictures. Two
      // pictures have none between them.
      const signals: readonly Float64Array[] | undefined = count > 1 && skin.signals
        ? poses.map((_, pose) => skin.signals!(pictureAt(pose).posed))
        : undefined;
      /** By how much rounding alone can part each solved surface from a blend of itself, by its pose. */
      const solved: Map<number, number> = new Map();
      // A fitted layer also depends on the wearer, riders and obstacles.
      // A solver that does not list its inputs cannot certify a hold.
      const holds = (from: number, to: number): boolean => {
        if (skin.depends === undefined) return false;
        movers ??= listMovers(skin);
        return holdsPose(movers, pictureAt(from), pictureAt(to));
      };
      const bound = (from: number, to: number): number => holds(from, to) ? solved.get(from)! : Infinity;
      const surfaces = new Map<number, AutoMovieGeometrySkinKeys.ISurface>();
      const surfaceAt = (pose: number): AutoMovieGeometrySkinKeys.ISurface => {
        const known = surfaces.get(pose);
        if (known !== undefined) return known;
        const picture = pictureAt(pose);
        const guide = leading.length > 0 ? picture.values[leading[0]!]!
          : following.length > 0 ? picture.posed.values[following[0]!]! : 0;
        const prior = previousPart?.get(guide);
        const made: ISolve = prior && sharesSurface(skin, prior.posed, picture.posed)
          ? prior
          : solveAt(picture.posed);
        latest = made;
        currentPart?.set(guide, made);
        if (pose === count) ended = made;
        solved.set(pose, made.rounding);
        surfaces.set(pose, made.surface);
        return made.surface;
      };
      const chosen = AutoMovieGeometryMotionKeys.select(poses, surfaceAt, miss, 1, signals, bound);
      const pending = listUnprovenPictures(chosen, solved.keys(), bound);
      for (const pose of pending) {
        unproven.push(pictureAt(pose).second);
        surfaceAt(pose);
      }
      // An inserted key changes both adjacent lines. Keep every measured
      // point on a failed line so no earlier comparison is lost.
      const kept: { pose: number; value: AutoMovieGeometrySkinKeys.ISurface }[] = [];
      const measured = pending.length ? [...surfaces.keys()].sort((a, b) => a - b) : [];
      let cursor = 0;
      for (const [index, next] of chosen.entries()) {
        const previous = chosen[index - 1];
        if (previous && !next.certified) {
          while (cursor < measured.length && measured[cursor]! <= previous.pose) ++cursor;
          const begin = cursor;
          let failed = false;
          while (cursor < measured.length && measured[cursor]! < next.pose) {
            const pose = measured[cursor++]!;
            if (failed) continue;
            const from = pictureAt(previous.pose).second;
            const to = pictureAt(next.pose).second;
            const at = pictureAt(pose).second;
            if (to <= from || miss(previous.value, next.value, (at - from) / (to - from), surfaces.get(pose)!) > 1)
              failed = true;
          }
          if (failed) for (let i = begin; i < cursor; ++i) {
            const pose = measured[i]!;
            kept.push({ pose, value: surfaces.get(pose)! });
          }
        }
        kept.push(next);
      }
      return kept.map(({ pose, value }, index) => {
        const { second, posed } = pictureAt(pose);
        const next = kept[index + 1];
        // A certified error bound need not mean that the surface itself holds.
        const until = next && holds(pose, next.pose) ? pictureAt(next.pose).second : undefined;
        return {
          second,
          ...(until !== undefined && until > second && { heldUntil: until }),
          surface: skin.shade(posed, value),
        };
      });
    }

    /** Solve a pose, or take the surface that is shown to be the same bit for bit. */
    function solveAt(posed: IPicture["posed"]): ISolve {
      const known: ISolve | undefined = [latest, ended].find((one) => one && sharesSurface(skin, one.posed, posed));
      if (known !== undefined) return (latest = known);
      const surface: AutoMovieGeometrySkinKeys.ISurface = skin.solve(posed);
      return (latest = { posed, surface, rounding: requested === undefined ? boundMissRounding(miss, surface) : Infinity });
    }
  }

  /** Pose the rig of the model once at each second of an interval without a jump, for all skins that follow it. */
  function readPictures({ start, end, count }: ISkinSteps): IPictures {
    const pictures: Map<number, IPicture> = new Map();
    if (start === end || !stated) count = 0;
    else if (constant) count = 1;
    return {
      end,
      count,
      pictureAt: (pose) => {
        const known: IPicture | undefined = pictures.get(pose);
        if (known !== undefined) return known;
        const second: number = count === 0 ? start : pose === count
          ? end
          : start + (pose * (end - start)) / count;
        const previous = pictures.get(pose - 1);
        const values: Float64Array = constant && previous ? previous.values : valuesAt(
          second,
          pose === count && end > start ? "left" : "right",
        );
        const posed = previous && (previous.values === values ||
          values.every((value, i) => Object.is(value, previous.values[i])))
          ? previous.posed
          : drawn.pose(values);
        const picture: IPicture = { second, values, posed };
        pictures.set(pose, picture);
        return picture;
      },
    };
  }

  /** The curves that can change what a skin reads, or all where it does not state that. */
  function listMovers({ depends }: AutoMovieGeometrySkinKeys.ISkin): readonly IActiveCurve[] {
    if (depends === undefined) return activeCurves;
    const movers: ReadonlySet<number> = new Set(drawn.movers(depends));
    return activeCurves.filter(({ coordinate }) => movers.has(coordinate));
  }

  /** Whether none of some curves moves at any instant between two pictures. */
  function holdsPose(curves: readonly IActiveCurve[], from: IPicture, to: IPicture): boolean {
    return curves.every(({ coordinate, curve }) =>
      Object.is(from.values[coordinate], to.values[coordinate]) &&
      holdsBetween(curve, from.second, to.second, from.values[coordinate]!));
  }

  /** The value of each staged coordinate at one second. */
  function valuesAt(second: number, side: "left" | "right"): Float64Array {
    const values: Float64Array = still.slice();
    for (let i: number = 0; i < activeCurves.length; ++i) {
      const { coordinate, curve } = activeCurves[i]!;
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, values, undefined, coordinate);
    }
    return values;
  }
}

/** The curve of a staged coordinate that has one. */
interface IActiveCurve {
  readonly coordinate: number;
  readonly curve: IAutoMovieStagedCurve;
}

/** An interval without a jump in even steps. */
interface IPictures {
  /** Last second of this part, also when one key serves the whole part. */
  readonly end: number;

  /** Number of the last picture, 0 when the body stands. */
  readonly count: number;

  /** The body at a picture, or at a fraction of the way to the next one. */
  readonly pictureAt: (pose: number) => IPicture;
}

/** The body as all of its skins see it at one second. */
interface IPicture {
  readonly second: number;

  /** The value of each staged coordinate. */
  readonly values: Float64Array;

  /** The rig of the model with them. */
  readonly posed: ReturnType<IDrawnRig["pose"]>;
}

/** The surface of a skin at a pose. */
interface ISolve {
  readonly posed: IPicture["posed"];
  readonly surface: AutoMovieGeometrySkinKeys.ISurface;

  /** By how much rounding alone can part the surface from a blend of itself. */
  readonly rounding: number;
}

/** Numbers of the coordinates between both sides of the folds, with further ones, rising. */
function turning(
  { links, coordinates }: Pick<IAutoMovieResolvedRig, "links" | "coordinates">,
  folds: readonly ISkinFold[],
  further: ReadonlySet<number>,
): readonly number[] {
  const moved: ReadonlySet<number> = new Set(
    folds.flatMap(({ from, to }) => linkWay(links, from, to)),
  );
  return coordinates.flatMap(({ link }, index) =>
    moved.has(link) || further.has(index) ? [index] : [],
  );
}

function scaled({ unit }: IAutoMovieResolvedCoordinate, value: number): number {
  return unit === "deg" ? (value * Math.PI) / 180 : value;
}

/** The greatest side of the box around a skin at rest, metres. */
function sizeOf(positions: ArrayLike<number>): number {
  let lowX: number = Infinity;
  let lowY: number = Infinity;
  let lowZ: number = Infinity;
  let highX: number = -Infinity;
  let highY: number = -Infinity;
  let highZ: number = -Infinity;
  for (let i: number = 0; i + 2 < positions.length; i += 3) {
    const x: number = positions[i]!;
    const y: number = positions[i + 1]!;
    const z: number = positions[i + 2]!;
    if (x < lowX) lowX = x;
    if (x > highX) highX = x;
    if (y < lowY) lowY = y;
    if (y > highY) highY = y;
    if (z < lowZ) lowZ = z;
    if (z > highZ) highZ = z;
  }
  return Math.max(highX - lowX, highY - lowY, highZ - lowZ);
}

/** Whether `motion` is already sliced to `body = 0` over `interval` (e.g. from `cutSkinMotion`). */
function isAlreadyCut(
  motion: IAutoMovieStagedMotion,
  bodyIndex: number,
  interval: AutoMovieKinematicsSkinKeys.IProps["interval"],
): boolean {
  if (
    bodyIndex !== 0 ||
    motion.bodies.length !== 1 ||
    motion.relations.length !== 0 ||
    motion.events.length !== 0 ||
    motion.instants.length !== 0 ||
    motion.interval.start !== interval.start ||
    motion.interval.end !== interval.end
  )
    return false;
  const body = motion.bodies[0]!;
  if (body.loose.length !== 0 || body.placements.length !== 1) return false;
  const placement = body.placements[0]!;
  if (
    placement.type !== "free" ||
    placement.interval.start !== interval.start ||
    placement.interval.end !== interval.end
  )
    return false;
  const isZeroOriginConst = (
    curve: IAutoMovieStagedCurve | undefined,
    expected: readonly number[],
  ): boolean => {
    if (
      curve === undefined ||
      curve.repeats !== undefined ||
      curve.times.length !== 2 ||
      curve.times[0] !== interval.start ||
      curve.times[1] !== interval.end
    )
      return false;
    for (let c: number = 0; c < expected.length; ++c) {
      if (
        curve.coefficients[4 * c] !== expected[c] ||
        curve.coefficients[4 * c + 1] !== 0 ||
        curve.coefficients[4 * c + 2] !== 0 ||
        curve.coefficients[4 * c + 3] !== 0
      )
        return false;
    }
    return true;
  };
  if (
    !isZeroOriginConst(motion.curves[placement.place], [0, 0, 0]) ||
    !isZeroOriginConst(motion.curves[placement.attitude], [0, 0, 0, 1])
  )
    return false;
  for (let i: number = 0; i < body.exists.length; ++i) {
    const life = body.exists[i]!;
    if (life.start < interval.start || life.end > interval.end) return false;
  }
  for (let i: number = 0; i < body.coordinates.length; ++i) {
    const idx: number = body.coordinates[i]!;
    if (idx < 0) continue;
    const curve = motion.curves[idx];
    if (
      curve === undefined ||
      curve.repeats !== undefined ||
      // Only the piece active at the start may keep its earlier origin.
      (curve.times[0]! < interval.start &&
        (interval.start === interval.end || curve.times[1]! <= interval.start)) ||
      curve.times[curve.times.length - 1]! > interval.end
    )
      return false;
  }
  return true;
}
