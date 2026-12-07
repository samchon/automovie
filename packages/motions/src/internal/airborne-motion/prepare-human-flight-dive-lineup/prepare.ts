import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineMotionBound,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAssembleHumanPosture } from "../../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareHumanFlightIncoming } from "../prepareHumanFlightIncoming";
import type { IHipOffset as IPrepareHumanFlightDiveLineupHipOffset } from "./IHipOffset";
import type { IPreparedDive as IPrepareHumanFlightDiveLineupPreparedDive } from "./IPreparedDive";
import type { ISpan as IPrepareHumanFlightDiveLineupSpan } from "./ISpan";
import { MARKERS as PREPARE_HUMAN_FLIGHT_DIVE_LINEUP_MARKERS } from "./MARKERS";
import { direct as prepareHumanFlightDiveLineupDirect } from "./direct";
import { prepareHipOffset } from "./prepareHipOffset";
import { prepareLineupReader } from "./prepareLineupReader";
import { refuse as prepareHumanFlightDiveLineupRefuse } from "./refuse";

/** Bind direct airborne shape keys to the measured hands-first entry path. */
export function prepare(
  context: IAutoMovieMotionHumanActionContext,
  props: Omit<IAutoMovieMotionHumanFlight.IWaterEntry, "takeoff" | "velocity"> & { velocity?: IAutoMovieVector3 },
  measure: (props: IAutoMovieMotionHumanFlight.IWaterEntry) => IAutoMovieMotionHumanFlight.IWaterEntryPrepared,
): IPrepareHumanFlightDiveLineupPreparedDive {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const { release, water, gravity = AutoMovieEngineGravity.STANDARD } = props;
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> = prepareAssembleHumanPosture(
    body,
  );
  const bonesAt: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    PREPARE_HUMAN_FLIGHT_DIVE_LINEUP_MARKERS,
  );
  const offset: IPrepareHumanFlightDiveLineupHipOffset = prepareHipOffset(
    body,
    assemble,
  );
  const incoming: ReturnType<typeof prepareHumanFlightIncoming> = prepareHumanFlightIncoming(
    context,
    release,
  );
  const takeoff: IAutoMovieMotionHumanPosture = incoming.posture;
  const velocity: IAutoMovieVector3 = props.velocity ?? incoming.motion?.(offset.point) ?? context.entry.velocity.linear;
  const entry: IAutoMovieMotionHumanFlight.IWaterEntryPrepared = measure({
    ...props,
    takeoff,
    velocity,
  });
  const shape: IAutoMovieMotionHumanPosture = prepareHumanFlightDiveLineupDirect(
    entry.posture,
  );
  const finalOffset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    shape.root,
    entry.hips,
  );
  const longest: number = Math.max(
    ...PREPARE_HUMAN_FLIGHT_DIVE_LINEUP_MARKERS.map(lever),
  );
  return {
    entry,
    prepareLineup: prepareLineupReader(
      {
        release,
        takeoff,
        shape,
        hipsAt: entry.hipsAt,
        entryTime: entry.time,
        finalOffset,
      },
      offset.pose,
      clear,
    ),
  };

  function lever(marker: AutoMovieHumanoidBone): number {
    let length: number = 0;
    let bone: AutoMovieHumanoidBone = marker;
    while (bone !== "hips") {
      const index: number = AutoMovieEngineBoneIndex[bone];
      const parent: AutoMovieHumanoidBone | null = body.bones[index]!.parent;
      if (parent === null) break;
      length += AutoMovieEngineVector3.distance(body.rest[index]!, body.rest[AutoMovieEngineBoneIndex[parent]]!);
      bone = parent;
    }
    return length;
  }

  function clear(span: IPrepareHumanFlightDiveLineupSpan, start: number, angular: number): void {
    const vertical: number = Math.max(
      Math.abs(velocity.y - gravity * (start - release)),
      Math.abs(velocity.y - gravity * (span.end - release)),
    );
    const speed: number = AutoMovieEngineMotionBound.chainSpeed(
      vertical,
      [angular],
      [longest],
    )!;
    // Conservative advancement with the FCL angular lever bound already
    // implemented by AutoMovieEngineMotionBound.chainSpeed.
    for (let time: number = start;;) {
      const shown: IAutoMovieResolvedBones = bonesAt(
        assemble(span.at(time)).pose,
      );
      const gap: number = Math.min(...PREPARE_HUMAN_FLIGHT_DIVE_LINEUP_MARKERS.map((bone) => shown[AutoMovieEngineBoneIndex[bone]]!.worldPosition.y)) - water;
      if (gap <= AutoMovieEngineFilmTolerance.REFINEMENT)
        throw prepareHumanFlightDiveLineupRefuse("line-up", time, "a displayed marker reaches the water before the dry line-up");
      if (time === span.end) return;
      const next: number = Math.min(span.end, time + gap / (2 * speed));
      if (next === time) throw prepareHumanFlightDiveLineupRefuse("line-up", time, "the dry interval cannot be certified at the current clock resolution");
      time = next;
    }
  }
}
