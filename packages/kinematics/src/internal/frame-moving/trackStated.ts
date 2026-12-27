import type {
  AutoMovieCompilerSide,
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
import { frameSecond } from "./frameSecond";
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
  const { staging } = timed;
  const tell = (finding: IPasses.IFinding): void =>
    props.tell({ ...finding, segments });

  // Follow the clock all the way to the part. A delay can lead to a known
  // second inside a hold, and a hold inside a delay can still look ahead.
  const isFound = (
    frame: IAutoMovieResolvedFrame,
    at: number,
    side: AutoMovieCompilerSide,
  ): boolean => {
    if (frame.type === "loose") {
      const { body } = frame;
      const { loose } = staging.bodies[body]!.rig.sites[frame.site]!;
      return at > begin && finds({ body, link: null, loose });
    }
    if (frame.type === "fixed")
      return at > begin &&
        frame.body !== -1 &&
        finds({ body: frame.body, link: frame.link, loose: null });
    if (frame.rule.type === "base") return false;
    const then = frameSecond(timed, frame, at, side);
    if (then) return isFound(frame.of[0]!, then.second, then.side);
    return frame.of.some((inner) => isFound(inner, at, side)) ||
      (at > begin && Array.from(frame.bodies).some((body) =>
        finds({ body, link: null, loose: null }),
      ));
  };

  let { frame } = props;
  if (frame.type === "derived" && (frame.rule.type === "held" ||
    frame.rule.type === "delayed") &&
      isFound(frame, interval.end, "left"))
    while (
      frame.type === "derived" &&
      (frame.rule.type === "held" ||
      frame.rule.type === "delayed")
    )
      frame = frame.of[0]!;
  const followed: ReturnType<typeof followLoose> = followLoose(
    timed,
    { pieces, masses: [], runs },
    listMatter(frame),
  );
  followed.warnings?.forEach(tell);
  if (!followed.success) followed.errors.forEach(tell);
  if (followed.value === null) return null;
  const loose = followed.value;
  if (frame === props.frame) {
    const tracks: IAutoMovieStagingResult<readonly IRootCurves[]> = trackFrames(
      {
        timed,
        pieces,
        frames: [frame],
        within: null,
        interval,
        loose,
        name,
        tell,
      },
    );
    tracks.warnings?.forEach(tell);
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
  placed.warnings?.forEach(tell);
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
