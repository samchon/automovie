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
import { cutSkinMotion } from "./cutSkinMotion";
import { cutSkinSteps } from "./cutSkinSteps";
import { limitSkinMiss } from "./limitSkinMiss";
import { linkWay } from "./linkWay";
import { listSkinFolds } from "./listSkinFolds";
import { measureSkinReaches } from "./measureSkinReaches";
import { prepareDrawnRig } from "./prepareDrawnRig";

const PRODUCER: string = "AutoMovieKinematicsSkinKeys.choose";

/** The share of its lever that a small fold may miss at most, so that a lid is as exact as a hip. */
const LEVER_SHARE: number = 1 / 50;

/**
 * Solve the skins of one body over an interval and keep the surfaces between which the straight
 * blend stays as near as the picture can show.
 *
 * The poses are read once for each picture. The choice of keys solves only those that it needs.
 */
export function chooseSkinKeys(
  { motion: whole, body: number, model, prepared, interval }: AutoMovieKinematicsSkinKeys.IProps,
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
  const motion: IAutoMovieStagedMotion = isAlreadyCut(whole, number, interval)
    ? whole
    : cutSkinMotion(whole, number, interval);
  const body: IAutoMovieStagedBody = motion.bodies[0]!;
  const { rig, coordinates, still } = body;
  const { poser, skins, lost } = prepared ??
    AutoMovieGeometrySkinKeys.prepareModel(model);
  const findings: readonly StagedFinding[] = lost.map((part) =>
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
  const activeCurves: { readonly coordinate: number; readonly curve: IAutoMovieStagedCurve }[] = [];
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
  const constant: boolean = activeCurves.every(({ curve }) =>
    !(curve.repeats?.rise[0]) && curve.coefficients.every(
      (value, index) => value === (index % 4 === 0 ? curve.coefficients[0] : 0),
    ),
  );
  const parts: readonly IPictures[] = cutSkinSteps({
    motion, body: 0, interval, longest: AutoMovieGeometryMotionSampling.FRAME_STEP,
  }).map(readPictures);
  const tracks: readonly IAutoMovieSkinTrack[] = skins.flatMap((skin) => {
    const track: IAutoMovieSkinTrack = solve(skin);
    return skin.split?.(track) ?? [track];
  });
  return answerWith<readonly IAutoMovieSkinTrack[]>(
    tracks.filter(({ keys }) => keys.length > 0),
    findings,
  );

  function solve(skin: AutoMovieGeometrySkinKeys.ISkin): IAutoMovieSkinTrack {
    const { mesh, rest, reach, reads } = skin;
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
    return { part: skin.part, reach, keys: parts.flatMap(choose) };

    /** Choose the keys of an interval without a jump, read from inside of it. */
    function choose(
      { count, pictureAt }: IPictures,
    ): readonly IAutoMovieSkinTrack.IKey[] {
      // A body that stands has one surface.
      if (count === 0) {
        const { second, posed } = pictureAt(0);
        return [{ second, surface: skin.shade(posed, skin.solve(posed)) }];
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
      return AutoMovieGeometryMotionKeys.select(poses, (pose) => skin.solve(pictureAt(pose).posed), miss, 1)
        .map(({ pose, value }) => {
          const { second, posed } = pictureAt(pose);
          return { second, surface: skin.shade(posed, value) };
        });
    }
  }

  /** Pose the rig of the model once at each second of an interval without a jump, for all skins that follow it. */
  function readPictures({ start, end, count }: ISkinSteps): IPictures {
    const pictures: Map<number, IPicture> = new Map();
    if (constant && stated) count = 1;
    return {
      count: stated ? count : 0,
      pictureAt: (pose) => {
        const known: IPicture | undefined = pictures.get(pose);
        if (known !== undefined) return known;
        const second: number = pose === count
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

/** An interval without a jump in even steps. */
interface IPictures {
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
      curve.times[0]! < interval.start ||
      curve.times[curve.times.length - 1]! > interval.end
    )
      return false;
  }
  return true;
}
