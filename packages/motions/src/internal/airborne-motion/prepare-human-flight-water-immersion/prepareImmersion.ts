import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_CHANNEL_ORDER } from "../../action-channels/HUMAN_CHANNEL_ORDER";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import type { IFootProfile as IPrepareHumanFlightWaterImmersionFootProfile } from "./IFootProfile";
import type { IImmersionClock as IPrepareHumanFlightWaterImmersionImmersionClock } from "./IImmersionClock";
import type { IImmersionEntry as IPrepareHumanFlightWaterImmersionImmersionEntry } from "./IImmersionEntry";
import type { IWristProfile as IPrepareHumanFlightWaterImmersionWristProfile } from "./IWristProfile";
import { fixedShape as prepareHumanFlightWaterImmersionFixedShape } from "./fixedShape";
import { wristGap as prepareHumanFlightWaterImmersionWristGap } from "./wristGap";

/** Prepare the part that carries a body from water entry to its stop. */
export function prepareImmersion(
  release: number,
  entry: IPrepareHumanFlightWaterImmersionImmersionEntry,
  { start, stop, end }: IPrepareHumanFlightWaterImmersionImmersionClock,
  profile: IPrepareHumanFlightWaterImmersionWristProfile | IPrepareHumanFlightWaterImmersionFootProfile,
): IAutoMovieMotionHumanPreparedPart {
  const { time, hips, hipsAt, velocity }: IPrepareHumanFlightWaterImmersionImmersionEntry = entry;
  const { above, least, within } = AutoMovieMotionHumanRefusal.Bound;
  within("start", start, release, time, "s", "maximum");
  const stopLimit: number = profile.lead === "foot"
    ? Math.min(end, Number.MAX_VALUE)
    : end;
  within("stop", stop, time, stopLimit, "s", "minimum");
  // The held marker has the same downward parabola as the hips. With a dry
  // start its height is above the chord to the measured crossing throughout.
  const startHips: IAutoMovieVector3 =
    profile.lead === "foot" ? profile.startHips : hipsAt(start);
  above(`start ${profile.lead} clearance`, startHips.y - hips.y, 0, "m");

  const gap: number = profile.lead === "foot"
    ? profile.highestGap
    : prepareHumanFlightWaterImmersionWristGap(
        entry.posture,
        profile.markers,
        profile.wristHeight,
      );
  const duration: number = stop - time;
  const clearance: number = gap + AutoMovieEngineFilmTolerance.SITE;
  least("immersion duration", duration, (2 * clearance) / -velocity.y, "s");

  const posture: IAutoMovieMotionHumanPosture =
    profile.lead === "foot"
      ? entry.posture
      : prepareHumanFlightWaterImmersionFixedShape(entry.posture);
  const rootFromHips: IAutoMovieVector3 = profile.lead === "foot"
    ? profile.rootFromHips
    : AutoMovieEngineVector3.subtract(posture.root, hips);

  // Uniform braking from the measured velocity, as in the drop arrest.
  // OpenStax University Physics Volume 1, §3.4, equations 3.12 and 3.13.
  const halfRate: number = 0.5 / duration;
  const stopped: IAutoMovieMotionHumanPosture = {
    ...posture,
    root: AutoMovieEngineVector3.addScaled(
      posture.root,
      velocity,
      duration / 2,
    ),
  };
  if (profile.lead === "foot") {
    within(
      "stop height",
      stopped.root.y,
      -Number.MAX_VALUE,
      Number.MAX_VALUE,
      "m",
    );
    profile.admitStop(stopped.root, stop);
  }
  return prepareHumanPart({
    tracks: [
      {
        type: "posture",
        name: `flightWaterImmersion:${start}:${stop}`,
        slot: 0,
        start,
        end,
        over: true,
        channels: HUMAN_CHANNEL_ORDER,
        driven: HUMAN_CHANNEL_ORDER,
        read,
      },
    ],
    events: [entry.event, { name: "immersionStopped", time: stop }],
    ends: { kind: "immersed" },
    flights: 1,
  });

  function read(t: number): IAutoMovieMotionHumanPosture {
    if (t >= stop) return stopped;
    if (t < time)
      return {
        ...posture,
        root: AutoMovieEngineVector3.add(hipsAt(t), rootFromHips),
      };
    const elapsed: number = t - time;
    return {
      ...posture,
      root: AutoMovieEngineVector3.addScaled(
        posture.root,
        velocity,
        elapsed * (1 - elapsed * halfRate),
      ),
    };
  }
}
