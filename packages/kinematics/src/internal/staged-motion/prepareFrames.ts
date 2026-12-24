import type {
  IAutoMovieCompilerReader,
  IAutoMovieFrameReference,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsFramePlaying } from "../../services/AutoMovieKinematicsFramePlaying";
import { AutoMovieKinematicsMotionChecking } from "../../services/AutoMovieKinematicsMotionChecking";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IFrameNames } from "../staging-reading/IFrameNames";
import type { IReadingReport } from "../staging-reading/IReadingReport";
import type { IRigLayout } from "../staging-reading/IRigLayout";
import { addFinding } from "../staging-reading/addFinding";
import { layoutRig } from "../staging-reading/layoutRig";
import { openReport } from "../staging-reading/openReport";
import { resolveFrame } from "../staging-reading/resolveFrame";
import type { FramePlacer } from "./FramePlacer";
import { StagedMoments } from "./StagedMoments";
import { followFrames } from "./followFrames";
import { settleFrame } from "./settleFrame";

const PRODUCER: string = "AutoMovieKinematicsFramePlaying.prepare";

type Reader = IAutoMovieCompilerReader<AutoMovieKinematicsFramePlaying.IRead, readonly (AutoMovieKinematicsFramePlaying.IFrame | null)[]>;

/**
 * Test a motion, find what the names in the asked frames mean in it and prepare their
 * placing. Frames that are stated alike are resolved once and share their place. One that
 * means nothing in the motion has no place at any second.
 */
export function prepareFrames(
  props: AutoMovieKinematicsFramePlaying.IProps,
): IAutoMovieStagingResult<Reader, Reader | null> {
  const checked: IAutoMovieStagingResult<IAutoMovieStagedMotion> = AutoMovieKinematicsMotionChecking.check({ motion: props.motion });
  if (!checked.success) return checked;
  const motion: IAutoMovieStagedMotion = checked.value;
  const report: IReadingReport = openReport(PRODUCER);
  const moments: StagedMoments = new StagedMoments(motion, report);
  const layouts: Map<number, IRigLayout> = new Map();
  const names: IFrameNames = {
    address: { path: [], passes: [] },
    bodies: new Map(motion.bodies.map(({ id }, number) => [id, number])),
    layoutOf: (body) => {
      const layout: IRigLayout = layouts.get(body) ?? layoutRig(motion.bodies[body]!.rig);
      layouts.set(body, layout);
      return layout;
    },
    momentOf: (moment, segments) => moments.number(moment, segments),
    statementsOf: (_, segments) => {
      addFinding(report, {
        kind: "unsupported", segments: segments.slice(0, -1), expected: "A frame of the finished motion",
        reason: "A frame asks where the base alone would put a body, and a motion does not keep its bases.", fix: "Ask a staging for it, or name the frame itself.",
      });
      return [];
    },
  };

  const known: Map<string, IAutoMovieResolvedFrame | null> = new Map();
  const frames: readonly (IAutoMovieResolvedFrame | null)[] = props.frames.map((reference: IAutoMovieFrameReference, index) => {
    const text: string = JSON.stringify(reference);
    const before: IAutoMovieResolvedFrame | null | undefined = known.get(text);
    if (before !== undefined) return before;
    const segments: readonly (string | number)[] = ["frames", index];
    const found: IAutoMovieResolvedFrame | null = resolveFrame(names, report, segments, settleFrame(report, segments, reference));
    known.set(text, found);
    return found;
  });
  const told: StagedFinding[] = [...report.errors, ...report.told, ...report.warnings];
  const placer: FramePlacer = followFrames(PRODUCER, motion, frames, moments.seconds, props.frames.map((_, index) => ["frames", index]), told);
  const read = ({ second, side }: AutoMovieKinematicsFramePlaying.IRead) => placer(second, side ?? "right");
  return answerWith({ read, batch: (requests) => requests.map(read) }, told);
}
