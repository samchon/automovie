import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMotionKeys,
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
import type { ISkinPart } from "./ISkinPart";
import type { ISkinPoseKey } from "./ISkinPoseKey";
import type { ISkinReaches } from "./ISkinReaches";
import type { ISkinSteps } from "./ISkinSteps";
import { cutSkinMotion } from "./cutSkinMotion";
import { cutSkinSteps } from "./cutSkinSteps";
import { limitSkinMiss } from "./limitSkinMiss";
import { linkWay } from "./linkWay";
import { listSkinFolds } from "./listSkinFolds";
import { measureSkinReaches } from "./measureSkinReaches";
import { prepareDrawnRig } from "./prepareDrawnRig";
import { probeDeepest } from "./probeDeepest";

const PRODUCER: string = "AutoMovieKinematicsSkinKeys.choose";

/**
 * Greatest seconds between the poses that choose the keys: a frame of film. The curves
 * decide a shorter step where they are quick.
 */
const LONGEST_STEP: number = 1 / 24;

/** The share of its lever that a small fold may miss at most, so that a lid is as exact as a hip. */
const LEVER_SHARE: number = 1 / 50;

/**
 * Solve the skins of one body over an interval and keep the surfaces between which the straight
 * blend stays as near as the picture can show.
 */
export function chooseSkinKeys(
  { motion: whole, body: number, model, interval }: AutoMovieKinematicsSkinKeys.IProps,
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
  const { poser, skins, lost } = AutoMovieGeometrySkinKeys.prepareModel(model);
  const findings: StagedFinding[] = lost.map((part) =>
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
  const tracks: readonly IAutoMovieSkinTrack[] = skins.map(solve);
  return answerWith<readonly IAutoMovieSkinTrack[]>(
    tracks.filter(({ keys }) => keys.length > 0),
    findings,
  );

  function solve(skin: AutoMovieGeometrySkinKeys.ISkin): IAutoMovieSkinTrack {
    const { mesh, rest, reach, reads } = skin;
    const levers: ISkinReaches = measureSkinReaches(mesh, rest);
    const linkOf = (id: string): number => linkNumbers.get(id)!;
    const folds: readonly ISkinFold[] = listSkinFolds(
      mesh, levers, (id) => drawn.carriers[linkOf(id)]!, (link) => rig.links[link]!.parent,
    );
    const most: number = sizeOf(mesh.positions) * AutoMovieGeometrySkinKeys.SIZE_SHARE;
    const tolerance = (lever: number): number => Math.min(most, lever * LEVER_SHARE);
    const limits: Float64Array = limitSkinMiss(mesh, levers, tolerance);
    const miss = AutoMovieGeometrySkinKeys.prepareMiss(reach, limits.length, limits);

    /** The numbers of both rigs that move this skin. The others must not ask for a solve. */
    const leading: readonly number[] = turning(rig, folds, new Set());
    const following: readonly number[] = turning(
      drawn.poser.rig,
      listSkinFolds(mesh, levers, linkOf, (link) => links[link]!.parent),
      new Set(reads),
    );
    const keys: IAutoMovieSkinTrack.IKey[] = cutSkinSteps({
      motion, body: 0, interval, folds, reaches: listReaches(skin), tolerance, longest: LONGEST_STEP,
    }).flatMap((steps) => {
      const part: ISkinPart = partOf(steps);
      let [solved, off]: ReturnType<typeof choose> = choose(part);
      let last: ISkinPart = part;
      if (off && off.times > 1) {
        last = part.halve();
        [solved, off] = choose(last);
        if (off && off.times > 1) tellMiss(skin.part, last.secondOf(off.pose), off.times);
      }
      return solved.map(({ pose, value }) => ({ second: last.secondOf(pose), surface: value }));
    });
    return { part: skin.part, reach, keys };

    /** Choose the keys of an interval, and measure their blend where the skins press each other most. */
    function choose(
      part: ISkinPart,
    ): [keys: readonly ISkinPoseKey[], off: { readonly pose: number; readonly times: number } | null] {
      const posedAt = (pose: number) => drawn.pose(part.valuesOf(pose));
      const solved: readonly ISkinPoseKey[] = AutoMovieGeometryMotionKeys.select(
        part.poses,
        (pose) => skin.solve(posedAt(pose)),
        miss,
        1,
      ).map(({ pose, value }) => ({ pose, value: skin.shade(posedAt(pose), value) }));
      const probe: ReturnType<typeof probeDeepest> = probeDeepest(solved);
      return [
        solved,
        probe && {
          pose: probe.pose,
          times: miss(probe.from.value, probe.to.value, probe.share, skin.solve(posedAt(probe.pose))),
        },
      ];
    }

    function partOf({ start, end, count }: ISkinSteps): ISkinPart {
      const secondOf = (pose: number): number =>
        pose === count ? end : start + (pose * (end - start)) / count;
      const valuesOf = (pose: number): Float64Array =>
        valuesAt(secondOf(pose), pose === count && end > start ? "left" : "right");
      return {
        secondOf,
        valuesOf,
        halve: () => partOf({ start, end, count: 2 * count }),
        poses: Array.from({ length: count + 1 }, (_, pose): Float64Array => {
          const values: Float64Array = valuesOf(pose);
          const { values: posed } = drawn.pose(values);
          return Float64Array.of(
            ...leading.map((one) => scaled(rig.coordinates[one]!, values[one]!)),
            ...following.map((one) => scaled(own[one]!, posed[one]!)),
          );
        }),
      };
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

  /** What the staged channels move of a skin, by their numbers in the staged rig. */
  function listReaches({ moves }: AutoMovieGeometrySkinKeys.ISkin): ReadonlyMap<number, number> {
    return new Map([...moves].flatMap(([channel, metres]) => {
      const { of } = own[channel]!;
      const same: number = rig.coordinates.findIndex((one) => one.motion === "channel" && one.of === of);
      return same < 0 ? [] : [[same, metres] as const];
    }));
  }

  function tellMiss(part: string, second: number, times: number): void {
    findings.push({
      ...stagedFinding(PRODUCER, {
        kind: "missed",
        segments: ["model", "parts", part],
        value: second,
        expected: "A blend of two keys within the stated distance of the solved surface",
        reason: `At ${second.toFixed(3)} s the skin of "${part}" of ${body.id} lies ${times.toFixed(1)} times as far from its solved surface as it may.`,
        fix: "Let the motion fold the skin less quickly there.",
      }),
      severity: "warning",
    });
  }
}

/** Numbers of the coordinates between both sides of the folds, with further ones, rising. */
function turning(
  { links, coordinates }: Pick<IAutoMovieResolvedRig, "links" | "coordinates">,
  folds: readonly ISkinFold[],
  further: ReadonlySet<number>,
): readonly number[] {
  const moved: ReadonlySet<number> = new Set(
    folds.flatMap(({ from, to }) => linkWay(links, from, to).map(({ link }) => link)),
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
