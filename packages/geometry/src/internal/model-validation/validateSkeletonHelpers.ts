import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import type {
  AutoMovieClinicalAxis,
  IAutoMovieBone,
  IAutoMovieHelperBone,
  IAutoMovieHelperFollowTerm,
  IAutoMovieHelperSegmentTwist,
  IAutoMovieSkeleton,
  IAutoMovieViolationAppendRotationSink,
} from "@automovie/interface";

import { validateAngleRange } from "./validateAngleRange";
import { validateHelperClosures } from "./validateHelperClosures";
import { validateHelperDrivers } from "./validateHelperDrivers";
import { validateTransformScalars } from "./validateTransformScalars";

const validateClinicalJointAxesBasis = AutoMovieGeometryKinematicsOperations.validateClinicalJointAxesBasis;

/**
 * Admit a skeleton's helpers against its bones.
 *
 * Each helper needs a name no bone or earlier helper takes, a parent among the
 * bones or the helpers before it, finite rest scalars, ordered ranges, a slide
 * range holding the rest on each axis, a clinical axis basis where it declares
 * one, a follow source among the bones with finite shares, and, where it turns
 * by a segment's twist, a bone for its parent, the segment's parent and end
 * among the bones and a fraction in `[0, 1]`. Closures are admitted by
 * `validateHelperClosures` and the skeleton's drivers by
 * `validateHelperDrivers`.
 *
 * @param skeleton The skeleton declaring the helpers.
 * @param path Diagnostic path of `skeleton`.
 * @param collector Receives the violations.
 */
export function validateSkeletonHelpers(
  skeleton: IAutoMovieSkeleton,
  path: string,
  collector: IAutoMovieViolationAppendRotationSink,
): void {
  const bones: Set<string> = new Set(
    skeleton.bones.map((bone: IAutoMovieBone): string => bone.bone),
  );
  const helpers: Set<string> = new Set();
  (skeleton.helpers ?? []).forEach(
    (helper: IAutoMovieHelperBone, i: number): void => {
      const hp: string = `${path}.helpers[${i}]`;
      if (bones.has(helper.bone))
        collector.push(
          "type",
          `${hp}.bone`,
          `helper "${helper.bone}" collides with a skeleton bone`,
          helper.bone,
        );
      else if (helpers.has(helper.bone))
        collector.push(
          "type",
          `${hp}.bone`,
          `helper "${helper.bone}" is declared more than once`,
          helper.bone,
        );
      if (!bones.has(helper.parent) && !helpers.has(helper.parent))
        collector.push(
          "type",
          `${hp}.parent`,
          `helper parent "${helper.parent}" is neither a bone of the skeleton nor a helper declared before "${helper.bone}"`,
          helper.parent,
        );
      helpers.add(helper.bone);
      validateTransformScalars({
        transform: helper.rest,
        path: `${hp}.rest`,
        label: "skeleton helper rest transform",
        collector,
      });
      for (const axis of AXES) {
        const range = helper.constraint[axis];
        if (range === null) continue;
        for (const bound of ["min", "max"] as const)
          if (!Number.isFinite(range[bound]))
            collector.push(
              "range",
              `${hp}.constraint.${axis}.${bound}`,
              "helper angle bound must be finite degrees",
              range[bound],
            );
        validateAngleRange(range, `${hp}.constraint.${axis}`, collector);
      }
      if (helper.slide !== undefined && helper.slide !== null)
        for (const key of ["x", "y", "z"] as const) {
          const min: number = helper.slide.min[key];
          const max: number = helper.slide.max[key];
          if (!(Number.isFinite(min) && min <= 0))
            collector.push(
              "range",
              `${hp}.slide.min.${key}`,
              "helper slide minimum must be finite metres at most zero",
              min,
            );
          if (!(Number.isFinite(max) && max >= 0))
            collector.push(
              "range",
              `${hp}.slide.max.${key}`,
              "helper slide maximum must be finite metres at least zero",
              max,
            );
        }
      if (helper.axes !== undefined)
        for (const issue of validateClinicalJointAxesBasis(
          helper.axes,
          `${hp}.axes`,
        ))
          collector.push("range", issue.path, issue.expected, issue.value);
      const twist: IAutoMovieHelperSegmentTwist | null | undefined =
        helper.segmentTwist;
      if (twist !== undefined && twist !== null) {
        if (helpers.has(helper.parent))
          collector.push(
            "type",
            `${hp}.parent`,
            `segment-twist helper "${helper.bone}" must ride a bone of the skeleton`,
            helper.parent,
          );
        for (const part of ["parent", "end"] as const)
          if (twist[part] !== null && !bones.has(twist[part]))
            collector.push(
              "type",
              `${hp}.segmentTwist.${part}`,
              `segment ${part} "${twist[part]}" is not a bone of the skeleton`,
              twist[part],
            );
        if (twist.carriesEnd === true && twist.parent === null)
          collector.push(
            "type",
            `${hp}.segmentTwist.parent`,
            "a segment that carries its end's twist needs the bone to measure it from",
            twist.parent,
          );
        if (!(twist.fraction >= 0 && twist.fraction <= 1))
          collector.push(
            "range",
            `${hp}.segmentTwist.fraction`,
            "segment fraction must be finite in [0, 1]",
            twist.fraction,
          );
      }
      if (helper.follow === undefined || helper.follow === null) return;
      if (!bones.has(helper.follow.source))
        collector.push(
          "type",
          `${hp}.follow.source`,
          `follow source "${helper.follow.source}" is not a bone of the skeleton`,
          helper.follow.source,
        );
      helper.follow.terms.forEach(
        (term: IAutoMovieHelperFollowTerm, t: number): void => {
          for (const sign of ["positive", "negative"] as const)
            if (!Number.isFinite(term[sign]))
              collector.push(
                "range",
                `${hp}.follow.terms[${t}].${sign}`,
                "follow share must be finite",
                term[sign],
              );
        },
      );
    },
  );
  validateHelperClosures(skeleton, path, collector);
  if (skeleton.drivers !== undefined)
    validateHelperDrivers(skeleton, path, collector);
}

const AXES: readonly AutoMovieClinicalAxis[] = [
  "flexion",
  "abduction",
  "twist",
];
