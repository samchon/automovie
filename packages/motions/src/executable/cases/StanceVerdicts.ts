import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerMotion,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import { requireValue } from "./requireValue";
import type { everydayVerdicts } from "./internal/everydayVerdicts";

/**
 * Compiler-backed observations of a held stance on displayed poses: a joint's
 * clinical angles and the included angle between two segments meeting at a
 * shared middle joint via `compareFrames` `tilt`.
 *
 * Single-foot extrapolated centre-of-mass margin is not yet exposed on
 * `IAutoMovieCompilerMotion` (two-foot support is exposed via
 * `stabilityMargin`).
 */
export namespace StanceVerdicts {
  export type IPlayback = everydayVerdicts.IPlayback;

  /**
   * A joint's displayed clinical angles at `filmSecond`, degrees: flexion,
   * abduction and twist, or zeros when the pose omits the joint.
   */
  export function joint(
    reader: Pick<IAutoMoviePerformanceReader, "read">,
    subject: string,
    bone: AutoMovieHumanoidBone,
    filmSecond: number,
  ): [number, number, number] {
    const sample = requireValue(reader.read({ filmSecond }));
    const actor = sample.performers.find((row) => row.id === subject);
    if (!actor?.motion) throw new Error(`Missing posed motion for ${subject} at ${filmSecond} s.`);
    const match = actor.motion.pose.joints.find((row) => row.bone === bone);
    return [match?.flexion ?? 0, match?.abduction ?? 0, match?.twist ?? 0];
  }

  /**
   * The included angle at `middle` between the segments `middle -> proximal`
   * and `middle -> distal`, in degrees (180 for a straight limb).
   */
  export function included(
    { motion, reader }: {
      readonly motion: { readonly audit: Pick<IAutoMovieCompilerMotion["audit"], "compareFrames"> };
      readonly reader: IAutoMoviePerformanceReader;
    },
    subject: string,
    proximal: AutoMovieHumanoidBone,
    middle: AutoMovieHumanoidBone,
    distal: AutoMovieHumanoidBone,
    at: IAutoMoviePerformanceReader.IInstant,
  ): number {
    return requireValue(motion.audit.compareFrames(reader, {
      first: { type: "segment", performer: subject, bones: [middle, proximal] },
      second: { type: "segment", performer: subject, bones: [middle, distal] },
      measure: "tilt",
      at,
    })).value;
  }

  /**
   * The minimum and maximum included angle at `middle` over a sampling grid,
   * in degrees.
   */
  export function includedRange(
    { motion, reader }: {
      readonly motion: { readonly audit: Pick<IAutoMovieCompilerMotion["audit"], "compareFrames"> };
      readonly reader: IAutoMoviePerformanceReader;
    },
    subject: string,
    proximal: AutoMovieHumanoidBone,
    middle: AutoMovieHumanoidBone,
    distal: AutoMovieHumanoidBone,
    at: IAutoMovieCompilerMotion.ISampling,
  ): { min: IAutoMovieCompilerMotion.IPeak; max: IAutoMovieCompilerMotion.IPeak } {
    const first: IAutoMovieCompilerMotion.ISegment = {
      type: "segment", performer: subject, bones: [middle, proximal],
    };
    const second: IAutoMovieCompilerMotion.ISegment = {
      type: "segment", performer: subject, bones: [middle, distal],
    };
    return {
      min: requireValue(motion.audit.compareFrames(reader, { first, second, measure: "tilt", extremum: "minimum", at })),
      max: requireValue(motion.audit.compareFrames(reader, { first, second, measure: "tilt", extremum: "maximum", at })),
    };
  }
}
