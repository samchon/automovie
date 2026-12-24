import type {
  IAutoMovieCompilerReader,
  IAutoMovieCoordinateReference,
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
import type { ReadingPath } from "../staging-reading/ReadingPath";
import { addFinding } from "../staging-reading/addFinding";
import { findRigCoordinate } from "../staging-reading/findRigCoordinate";
import { layoutRig } from "../staging-reading/layoutRig";
import { openReport } from "../staging-reading/openReport";
import { refuseName } from "../staging-reading/refuseName";
import { resolveFrame } from "../staging-reading/resolveFrame";
import type { FramePlacer } from "./FramePlacer";
import { StagedMoments } from "./StagedMoments";
import { followFrames } from "./followFrames";
import { settleFrame } from "./settleFrame";

/**
 * Test a motion, find what the names in the asked frames mean in it and prepare their
 * placing. Frames that are stated alike are resolved once and share their place. One that
 * means nothing in the motion has no place at any second.
 */
export function prepareFrames(
  props: AutoMovieKinematicsFramePlaying.IProps,
): IAutoMovieStagingResult<Reader, Reader | null> {
  const checked: IAutoMovieStagingResult<IAutoMovieStagedMotion> = AutoMovieKinematicsMotionChecking.check(
    { motion: props.motion },
  );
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
    // Only a frame of the base alone names statements, and those are settled before.
    statementsOf: () => [],
  };
  const rangeOf = (
    coordinate: IAutoMovieCoordinateReference,
    segments: ReadingPath,
  ): readonly [number, number] | null => {
    const body: number | undefined = names.bodies.get(coordinate.body);
    if (body === undefined) {
      refuseName(
        report,
        [...segments, "body"],
        coordinate.body,
        "a body of the motion",
        new Set(names.bodies.keys()),
      );
      return null;
    }
    const layout: IRigLayout | null = names.layoutOf(body);
    const number: number | null = layout &&
      findRigCoordinate(layout, report, segments, coordinate);
    if (number === null) return null;
    const { least, most } = motion.bodies[body]!.rig.coordinates[number]!;
    if (Number.isFinite(least) && Number.isFinite(most)) return [least, most];
    addFinding(report, {
      kind: "missing",
      segments,
      value: coordinate.of,
      expected: "A coordinate with a least and a greatest value",
      reason: `"${coordinate.of}" has no whole range, so no place in it has a value. The frame is read without it.`,
      fix: "State the number itself.",
    });
    return null;
  };

  const known: Map<string, IAutoMovieResolvedFrame | null> = new Map();
  const frames: readonly (IAutoMovieResolvedFrame | null)[] = props.frames.map(
    (reference: IAutoMovieFrameReference, index) => {
      const text: string = JSON.stringify(reference);
      const before: IAutoMovieResolvedFrame | null | undefined = known.get(text);
      if (before !== undefined) return before;
      const segments: readonly (string | number)[] = ["frames", index];
      const found: IAutoMovieResolvedFrame | null = resolveFrame(
        names,
        report,
        segments,
        settleFrame(report, segments, reference, rangeOf),
      );
      known.set(text, found);
      return found;
    },
  );
  const told: StagedFinding[] = [
    ...report.errors,
    ...report.told,
    ...report.warnings,
  ];
  const placer: FramePlacer = followFrames(
    PRODUCER,
    motion,
    frames,
    moments.seconds,
    props.frames.map((_, index) => ["frames", index]),
    props.tolerance,
    told,
  );
  const read = ({ second, side }: AutoMovieKinematicsFramePlaying.IRead) => placer(
    second,
    side ?? "right",
  );
  return answerWith({ read, batch: (requests) => requests.map(read) }, told);
}

const PRODUCER: string = "AutoMovieKinematicsFramePlaying.prepare";

type Reader = IAutoMovieCompilerReader<AutoMovieKinematicsFramePlaying.IRead, readonly (AutoMovieKinematicsFramePlaying.IFrame | null)[]>;
