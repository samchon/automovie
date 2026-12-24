import type {
  IAutoMovieCompilerReader,
  IAutoMovieFrameReference,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsFramePlaying } from "../../services/AutoMovieKinematicsFramePlaying";
import { AutoMovieKinematicsMotionChecking } from "../../services/AutoMovieKinematicsMotionChecking";
import type { IFrameNames } from "../staging-reading/IFrameNames";
import type { IReadingReport } from "../staging-reading/IReadingReport";
import type { IRigLayout } from "../staging-reading/IRigLayout";
import { addFinding } from "../staging-reading/addFinding";
import { closeReport } from "../staging-reading/closeReport";
import { layoutRig } from "../staging-reading/layoutRig";
import { openReport } from "../staging-reading/openReport";
import { resolveFrame } from "../staging-reading/resolveFrame";
import type { FramePlacer } from "./FramePlacer";
import { StagedMoments } from "./StagedMoments";
import { admitPlainFrame } from "./admitPlainFrame";
import { followFrames } from "./followFrames";

const PRODUCER: string = "AutoMovieKinematicsFramePlaying.prepare";

/**
 * Test a motion, find what the names in the asked frames mean in it and prepare their
 * placing. Frames that are stated alike are resolved once and share their place.
 */
export function prepareFrames(
  props: AutoMovieKinematicsFramePlaying.IProps,
): IAutoMovieStagingResult<IAutoMovieCompilerReader<AutoMovieKinematicsFramePlaying.IRead, readonly (AutoMovieKinematicsFramePlaying.IFrame | null)[]>> {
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
    const found: IAutoMovieResolvedFrame | null = admitPlainFrame(report, segments, reference) ? resolveFrame(names, report, segments, reference) : null;
    known.set(text, found);
    return found;
  });
  const resolved = closeReport(report, frames.flatMap((one) => (one ? [one] : [])));
  if (!resolved.success) return resolved;

  const placer: IAutoMovieStagingResult<FramePlacer> = followFrames(PRODUCER, motion, resolved.value, moments.seconds, props.frames.map((_, index) => ["frames", index]));
  if (!placer.success) return placer;
  const read = ({ second, side }: AutoMovieKinematicsFramePlaying.IRead) => placer.value(second, side ?? "right");
  return { success: true, value: { read, batch: (requests) => requests.map(read) } };
}
