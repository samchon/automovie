import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerReader,
  IAutoMovieCoordinateReference,
  IAutoMovieFrameReference,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsFramePlaying } from "../../services/AutoMovieKinematicsFramePlaying";
import { sameInput } from "../span-recalling/sameInput";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IFrameNames } from "../staging-reading/IFrameNames";
import { layoutRig } from "../staging-reading/layoutRig";
import { resolveFrame } from "../staging-reading/resolveFrame";
import type { FramePlacer } from "./FramePlacer";
import { StagedMoments } from "./StagedMoments";
import { followFrames } from "./followFrames";
import { settleFrame } from "./settleFrame";
import { wholeMotion } from "./wholeMotion";

/**
 * Find what the names in the asked frames mean in a motion and prepare their
 * placing. Frames that are stated alike are resolved once and share their place. One that
 * means nothing in the motion has no place at any second. A link that was left out of the rig of
 * its body because it only follows is found like any other one.
 */
export function prepareFrames(
  props: AutoMovieKinematicsFramePlaying.IProps,
): IAutoMovieStagingResult<Reader, Reader> {
  if (!props.frames.length)
    return { success: true, value: { read: () => [], batch: (requests) => requests.map(() => []) } };
  const motion: IAutoMovieStagedMotion = wholeMotion(props.motion);
  const report: AutoMovieGeometryRigReadingOperations.IReadingReport = AutoMovieGeometryRigReadingOperations.openReport(PRODUCER);
  const moments: StagedMoments = new StagedMoments(motion, report);
  const layouts: Map<number, AutoMovieGeometryRigReadingOperations.IRigLayout> = new Map();
  const names: IFrameNames = {
    address: { path: [], passes: [] },
    bodies: new Map(motion.bodies.map(({ id }, number) => [id, number])),
    layoutOf: (body) => {
      const layout: AutoMovieGeometryRigReadingOperations.IRigLayout = layouts.get(body) ?? layoutRig(motion.bodies[body]!.rig);
      layouts.set(body, layout);
      return layout;
    },
    momentOf: (moment, segments) => moments.number(moment, segments),
    // Only a frame of the base alone names statements, and those are settled before.
    statementsOf: () => [],
  };
  const rangeOf = (
    coordinate: IAutoMovieCoordinateReference,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ): readonly [number, number] | null => {
    const body: number | undefined = names.bodies.get(coordinate.body);
    if (body === undefined) {
      AutoMovieGeometryRigReadingOperations.refuseName(
        report,
        [...segments, "body"],
        coordinate.body,
        "a body of the motion",
        new Set(names.bodies.keys()),
      );
      return null;
    }
    const layout: AutoMovieGeometryRigReadingOperations.IRigLayout | null = names.layoutOf(body);
    const number: number | null = layout &&
      AutoMovieGeometryRigReadingOperations.findRigCoordinate(layout, report, segments, coordinate);
    if (number === null) return null;
    const { least, most } = motion.bodies[body]!.rig.coordinates[number]!;
    if (least > -Infinity && most < Infinity && least <= most)
      return [least, most];
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "missing",
      segments,
      value: coordinate.of,
      expected: "A coordinate with a least and a greatest value",
      reason: `"${coordinate.of}" has no whole range, so no place in it has a value. The frame is read without it.`,
      fix: "State the number itself.",
    });
    return null;
  };

  const known = props.frames.length > 1
    ? new Map<string, { reference: IAutoMovieFrameReference; frame: IAutoMovieResolvedFrame }>()
    : undefined;
  const count = (): number => report.errors.length +
    report.told.length +
    report.warnings.length;
  const frames: readonly (IAutoMovieResolvedFrame | null)[] = props.frames.map(
    (reference: IAutoMovieFrameReference, index) => {
      const text: string = known ? JSON.stringify(reference) : "";
      const before = known?.get(text);
      if (before && sameInput(before.reference, reference)) return before.frame;
      const start: number = count();
      const segments: readonly (string | number)[] = ["frames", index];
      const found: IAutoMovieResolvedFrame | null = resolveFrame(
        names,
        report,
        segments,
        settleFrame(report, segments, reference, rangeOf),
      );
      if (found && count() === start)
        known?.set(text, { reference, frame: found });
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
