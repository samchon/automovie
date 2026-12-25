import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import type { IRootCurves } from "../curve-writing/IRootCurves";
import { standCurve } from "../curve-writing/standCurve";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { followLoose } from "../loose-running/followLoose";
import { listMatter } from "../loose-running/listMatter";
import type { IMoving } from "./IMoving";
import { frameMotion } from "./frameMotion";
import { trackFrames } from "./trackFrames";

/**
 * Follow a frame of a statement through a finished movement, or answer `null`
 * when it cannot be followed, which is told.
 *
 * One that is read where something is at another second, and that second is only
 * being found now, is read where the finding begins, and that is told.
 *
 * @param props.runs What ran in the movement.
 * @param props.finds Whether the movement of a part is found only now.
 * @param props.begin Second from which it is found.
 * @param props.interval Seconds in which the frame is asked and exists.
 * @param props.name What moves, for a finding.
 * @param props.segments Where the statement names the frame, from its own fields
 *   on.
 * @param props.tell Takes the findings with these segments.
 */
export function trackStated(props: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly runs: IMovement["runs"];
  readonly frame: IAutoMovieResolvedFrame;
  readonly finds: (part: AutoMoviePhysicsLooseSimulation.IPart) => boolean;
  readonly begin: number;
  readonly interval: IAutoMovieMotionInterval;
  readonly name: string;
  readonly segments: IPasses.IFinding["segments"];
  readonly tell: IPasses["tell"];
}): IRootCurves | null {
  const { timed, pieces, runs, finds, begin, interval, name, segments } = props;
  const { staging, schedule: { seconds } } = timed;
  const tell = (finding: IPasses.IFinding): void =>
    props.tell({ ...finding, segments });

  /** What a frame names at another second that is only being found, or `null`. */
  const waitsFor = (
    frame: IAutoMovieResolvedFrame,
  ): IAutoMovieResolvedFrame | null => {
    if (frame.type !== "derived") return null;
    const { rule, of, moment } = frame;
    if (rule.type !== "held" && rule.type !== "delayed") return null;
    const last: number =
      rule.type === "held" ? seconds[moment]! : interval.end - rule.seconds;
    const inner: IAutoMovieResolvedFrame = of[0]!;
    return last > begin && isFound(inner) ? inner : null;
  };
  /** Whether something that is found only now places a frame. */
  const isFound = (frame: IAutoMovieResolvedFrame): boolean => {
    const { body } = frame.type === "derived" ? { body: -1 } : frame;
    if (frame.type === "loose") {
      const { loose } = staging.bodies[body]!.rig.sites[frame.site]!;
      return finds({ body, link: null, loose });
    }
    if (frame.type === "fixed")
      return body !== -1 && finds({ body, link: frame.link, loose: null });
    if (frame.rule.type === "base") return false;
    if (frame.rule.type === "held" || frame.rule.type === "delayed")
      return waitsFor(frame) !== null;
    return (
      frame.of.some(isFound) ||
      Array.from(frame.bodies).some((one) =>
        finds({ body: one, link: null, loose: null }),
      )
    );
  };

  let { frame } = props;
  let isEarly: boolean = false;
  for (let next = waitsFor(frame); next !== null; next = waitsFor(frame)) {
    frame = next;
    isEarly = true;
  }
  const followed: ReturnType<typeof followLoose> = followLoose(
    timed,
    { pieces, masses: [], runs },
    listMatter(frame),
  );
  if (!followed.success) {
    followed.errors.forEach(tell);
    return null;
  }
  const loose = followed.value;
  if (!isEarly) {
    const tracks: IAutoMovieStagingResult<readonly IRootCurves[]> = trackFrames(
      { timed, pieces, frames: [frame], within: null, interval, loose, name, tell },
    );
    if (tracks.success) return tracks.value[0]!;
    tracks.errors.forEach(tell);
    return null;
  }
  const placed: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
    timed,
    pieces,
    [frame],
    begin,
    "left",
    loose.placeAt,
  );
  if (!placed.success) {
    placed.errors.forEach(tell);
    return null;
  }
  tell(
    stagingFinding({
      kind: "uncalculated",
      severity: "warning",
      segments,
      value: begin,
      expected: "A place at a second that is known before",
      reason: `One of its frames is read where something is at another second, and the movement of that is found together with this statement. Its place at ${begin} s is taken.`,
      fix: "Name an earlier moment, or a frame that something else leads.",
    }),
  );
  const { position: { x, y, z }, rotation } = placed.value[0]!.at;
  const turn: readonly number[] = [
    rotation.x,
    rotation.y,
    rotation.z,
    rotation.w,
  ];
  return {
    place: standCurve("place", [x, y, z], interval),
    attitude: standCurve("attitude", turn, interval),
  };
}
