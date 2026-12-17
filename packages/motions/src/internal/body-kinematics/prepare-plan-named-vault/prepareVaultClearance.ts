import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBodyFitExterior } from "../../body-fit/exterior/IHumanBodyFitExterior";
import type { IHumanFitExteriorPair } from "../../body-fit/exterior/IHumanFitExteriorPair";
import type { IHumanFitPairsPair } from "../../body-fit/pairs/IHumanFitPairsPair";
import { NEAR } from "../../body-fit/prepare-human-body-fit-fit/NEAR";
import { prepareWithin } from "../../collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareWithin";
import { preparePose } from "../../collider-audit/auto-movie-motion-human-audit-tangle/preparePose";
import type { IHumanFitPairsCapsule } from "../../collider-distance/IHumanFitPairsCapsule";
import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";
import type { ISupportStationClearance } from "../../stationing/ISupportStationClearance";
import type { ISupportStationIntersection } from "../../stationing/ISupportStationIntersection";

/**
 * What a vault keeps clear between its keys, as its keys were fitted.
 *
 * Two body segments may pass into each other by the film's self bound
 * (`SELF`), and a collider into the top by the rigid bound the crossing is
 * checked against (`RIGID`). The deepest intersection past its bound is
 * returned.
 *
 * A vault folds one leg up and across the other, which the body fit's own
 * deep-fold pairs (arms and chest against the legs) do not read. A refitted
 * instant therefore also keeps the two thighs apart and each thigh apart from
 * the other leg's shank, each pair as far apart as it stands at rest, the
 * reference the reading measures depth beyond.
 */
export function prepareVaultClearance(
  body: IAutoMovieMotionHumanBody,
  exterior: IHumanBodyFitExterior,
): ISupportStationClearance {
  const tangle: ReturnType<typeof preparePose> = preparePose(body);
  const within = prepareWithin(body.tangle, []);
  const place = prepareHumanColliderPlacement(body);
  const parts = body.tangle.parts;
  return {
    exterior,
    pairs: prepareVaultLegPairs(body),
    room(speed, maximum, error) {
      const { SELF, RIGID } = AutoMovieCoreFilmTolerance;
      const since = new Float64Array(parts.length * parts.length);
      const available = new Float64Array(since.length);
      const rates = parts.map(({ bone }) => speed(bone));
      let outside: number = 0;
      let last: number = 0;
      return (time, radius, read): number => {
        // Reuse a pair's lower bound while it covers both children. Never
        // share these intervals between polynomials with different speeds.
        if (outside - Math.abs(last - time) <= radius) {
          last = time;
          outside = (NEAR + RIGID - error) / maximum;
          for (const { bone, contact } of exterior.read(read()))
            outside = Math.min(outside, (RIGID + contact.distance - error) / speed(bone));
        }
        let least: number = Math.min(radius, outside - Math.abs(last - time));
        if (least < 0) return least;
        for (const { index, depth, apart, base } of within(
          place(read()), [], (i: number): boolean => available[i]! - Math.abs(since[i]! - time) <= least,
        )) {
          const relative: number = rates[Math.floor(index / parts.length)]! + rates[index % parts.length]!;
          const bound: number = (SELF + (apart ? base : -depth) - error) / relative;
          since[index] = time;
          available[index] = bound;
          least = Math.min(least, bound);
        }
        return least;
      };
    },
    intersection(
      pose: IAutoMoviePose,
      refine = false,
    ): ISupportStationIntersection | undefined {
      const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
      let deepest: ISupportStationIntersection | undefined;
      let excess: number = 0;
      function admit(found: ISupportStationIntersection, bound: number): void {
        if (found.depth - bound <= excess) return;
        excess = found.depth - bound;
        deepest = found;
      }
      const pairs: IAutoMovieMotionHumanAuditTangle.IPair[] = tangle(bones);
      for (const { a, b, depth } of pairs)
        admit({ a, b, depth }, AutoMovieCoreFilmTolerance.SELF);
      const contacts: IHumanFitExteriorPair[] = exterior.read(bones);
      let near: ISupportStationIntersection | undefined;
      for (const { bone, subject, contact } of contacts) {
        const depth: number = -contact.distance;
        admit({ a: bone, b: subject, depth }, AutoMovieCoreFilmTolerance.RIGID);
        if (refine && depth > AutoMovieCoreFilmTolerance.RIGID - AutoMovieCoreFilmTolerance.REFINEMENT &&
            (near === undefined || depth > near.depth))
          near = { a: bone, b: subject, depth, near: true };
      }
      return deepest ?? near;
    },
  };
}

/**
 * The thigh against the other thigh and each thigh against the other leg's
 * shank, as capsules from each joint to the next sized by the body's measure.
 * A pair whose capsules already meet at rest is narrowed by that overlap,
 * shared between its two capsules, so the rest stance is kept apart exactly.
 */
function prepareVaultLegPairs(
  body: IAutoMovieMotionHumanBody,
): IHumanFitPairsPair[] {
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  function thigh(side: "left" | "right"): IHumanFitPairsCapsule {
    return {
      bone: `${side}UpperLeg`,
      end: `${side}LowerLeg`,
      radius: m.thighRadius,
    };
  }
  function shank(side: "left" | "right"): IHumanFitPairsCapsule {
    return {
      bone: `${side}LowerLeg`,
      end: `${side}Foot`,
      radius: m.shankRadius,
    };
  }
  function rest(
    capsule: IHumanFitPairsCapsule,
  ): readonly [IAutoMovieVector3, IAutoMovieVector3] {
    return [
      body.rest[AutoMovieCoreBoneIndex[capsule.bone]]!,
      body.rest[AutoMovieCoreBoneIndex[capsule.end]]!,
    ];
  }
  const named: readonly (readonly [IHumanFitPairsCapsule, IHumanFitPairsCapsule])[] = [
    [thigh("left"), thigh("right")],
    [thigh("left"), shank("right")],
    [thigh("right"), shank("left")],
  ];
  return named.map(([a, b]): IHumanFitPairsPair => {
    const [a0, a1] = rest(a);
    const [b0, b1] = rest(b);
    const overlap: number = Math.max(
      0,
      a.radius + b.radius -
        AutoMovieCoreMath.closestPointsBetweenSegments(a0, a1, b0, b1).distance,
    );
    return {
      a: { ...a, radius: a.radius - overlap / 2 },
      b: { ...b, radius: b.radius - overlap / 2 },
    };
  });
}
