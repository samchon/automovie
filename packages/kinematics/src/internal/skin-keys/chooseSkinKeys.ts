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
  const motion: IAutoMovieStagedMotion = cutSkinMotion(whole, number, interval);
  const body: IAutoMovieStagedBody = motion.bodies[0]!;
  const { rig, coordinates, still } = body;
  const { poser, skins, lost } = prepared ?? AutoMovieGeometrySkinKeys.prepareModel(model);
  const findings: readonly StagedFinding[] = lost.map((part) =>
    stagedFinding(PRODUCER, {
      kind: "missing",
      segments: ["model", "parts", part],
      value: null,
      expected: poser ? "Links of the rig of the model for all joints of the skin" : "The rig of the model",
      reason: poser
        ? `The skin of "${part}" follows a link that the rig of its model does not have. It is drawn as it rests.`
        : `The model of ${body.id} has no rig, so the skin of "${part}" is drawn as it rests.`,
      fix: poser ? "Name links that the rig has." : "Give the model its rig.",
    }),
  );
  if (!model.rig || skins.length === 0) return answerWith<readonly IAutoMovieSkinTrack[]>([], findings);
  const drawn: IDrawnRig = prepareDrawnRig(rig, model.rig);
  const { links, coordinates: own } = drawn.poser.rig;
  const linkNumbers: ReadonlyMap<string, number> = new Map(links.map(({ id }, index) => [id, index]));
  const parts: readonly ISkinSteps[] = cutSkinSteps({
    motion, body: 0, interval, longest: AutoMovieGeometryMotionSampling.FRAME_STEP,
  });
  const tracks: readonly IAutoMovieSkinTrack[] = skins.map(solve);
  return answerWith<readonly IAutoMovieSkinTrack[]>(
    tracks.filter(({ keys }) => keys.length > 0),
    findings,
  );

  function solve(skin: AutoMovieGeometrySkinKeys.ISkin): IAutoMovieSkinTrack {
    const { mesh, rest, reach, reads } = skin;
    const levers: ISkinReaches = measureSkinReaches(mesh, rest);
    const linkOf = (id: string): number => linkNumbers.get(id)!;
    const most: number = sizeOf(mesh.positions) * AutoMovieGeometrySkinKeys.SIZE_SHARE;
    const limits: Float64Array = limitSkinMiss(mesh, levers, (lever) => Math.min(most, lever * LEVER_SHARE));
    const miss = AutoMovieGeometrySkinKeys.prepareMiss(reach, limits.length, limits);

    /** The numbers of both rigs that move this skin. The others must not ask for a solve. */
    const leading: readonly number[] = turning(
      rig,
      listSkinFolds(mesh, levers, (id) => drawn.carriers[linkOf(id)]!, (link) => rig.links[link]!.parent),
      new Set(),
    );
    const following: readonly number[] = turning(
      drawn.poser.rig,
      listSkinFolds(mesh, levers, linkOf, (link) => links[link]!.parent),
      new Set(reads),
    );
    return { part: skin.part, reach, keys: parts.flatMap(choose) };

    /** Choose the keys of an interval without a jump, read from inside of it. */
    function choose({ start, end, count }: ISkinSteps): readonly IAutoMovieSkinTrack.IKey[] {
      const secondOf = (pose: number): number =>
        pose === count ? end : start + (pose * (end - start)) / count;
      const valuesOf = (pose: number): Float64Array =>
        valuesAt(secondOf(pose), pose === count && end > start ? "left" : "right");
      // Fast-path when none of the coordinates driving this skin have curves (constant pose).
      const hasMovingLeading: boolean = leading.some((one) => coordinates[one]! >= 0);
      const hasAnyCurve: boolean = hasMovingLeading || coordinates.some((c) => c >= 0);
      if (!hasAnyCurve) {
        const posed = drawn.pose(valuesOf(0));
        return [{ second: start, surface: skin.shade(posed, skin.solve(posed)) }];
      }
      // Cache `drawn.pose` once per sample index so `poses`, `skin.solve`, and `skin.shade` never re-pose.
      const posedCache: ReturnType<IDrawnRig["pose"]>[] = new Array(count + 1);
      const posedAt = (pose: number): ReturnType<IDrawnRig["pose"]> => {
        let hit = posedCache[pose];
        if (hit === undefined) {
          hit = drawn.pose(valuesOf(pose));
          posedCache[pose] = hit;
        }
        return hit;
      };
      // Turns count in radians, so that a turn and a slide weigh alike.
      const poses: readonly Float64Array[] = Array.from({ length: count + 1 }, (_, pose): Float64Array => {
        const values: Float64Array = valuesOf(pose);
        const posed = drawn.pose(values);
        posedCache[pose] = posed;
        return Float64Array.of(
          ...leading.map((one) => scaled(rig.coordinates[one]!, values[one]!)),
          ...following.map((one) => scaled(own[one]!, posed.values[one]!)),
        );
      });
      return AutoMovieGeometryMotionKeys.select(poses, (pose) => skin.solve(posedAt(pose)), miss, 1)
        .map(({ pose, value }) => ({ second: secondOf(pose), surface: skin.shade(posedAt(pose), value) }));
    }
  }

  /** The value of each staged coordinate at one second. */
  function valuesAt(second: number, side: "left" | "right"): Float64Array {
    const values: Float64Array = still.slice();
    coordinates.forEach((number, coordinate): void => {
      const curve: IAutoMovieStagedCurve | undefined = motion.curves[number];
      if (curve)
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, values, undefined, coordinate);
    });
    return values;
  }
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
  const low: number[] = [Infinity, Infinity, Infinity];
  const high: number[] = [-Infinity, -Infinity, -Infinity];
  for (let i: number = 0; i < positions.length; ++i) {
    low[i % 3] = Math.min(low[i % 3]!, positions[i]!);
    high[i % 3] = Math.max(high[i % 3]!, positions[i]!);
  }
  return Math.max(...high.map((value, axis) => value - low[axis]!));
}
