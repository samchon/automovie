import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "../../internal/action-channels/HUMAN_CHANNEL_ORDER";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeadingAngles } from "../../internal/body-kinematics/humanPostureHeadingAngles";
import { turnHumanPosture } from "../../internal/body-kinematics/turnHumanPosture";

export namespace prepareHumanFlightWaterImmersion {
  /** Bind the measured wrist entry to a fixed-shape terminal flight and immersion. */
  export function prepare(
    release: number,
    entry: IImmersionEntry,
    markers: IAutoMovieResolvedBones,
    wristHeight: number,
  ): IAutoMovieMotionHumanFlight.IWaterEntryPrepared["prepareImmersion"] {
    return function prepare<Instant extends string>(
      props: IAutoMovieMotionHumanFlight.IWaterImmersion<Instant>,
    ): IAutoMovieMotionHumanPreparedPart {
      const { phases }: IAutoMovieMotionHumanFlight.IWaterImmersion<Instant> = props;
      const clock: IImmersionClock = {
        start: phases.time(props.start),
        stop: phases.time(props.stop),
        end: phases.end,
      };
      return prepareImmersion(release, entry, clock, {
        lead: "wrist",
        markers,
        wristHeight,
      });
    };
  }

  /** Place a measured foot entry and admit the stop of its 14 markers. */
  export function prepareHumanFlightMeasuredImmersion(
    release: number,
    entry: IImmersionEntry,
    clock: IImmersionClock,
    profile: Omit<IFootProfile, "lead">,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareImmersion(release, entry, clock, {
      lead: "foot",
      ...profile,
    });
  }

  function prepareImmersion(
    release: number,
    entry: IImmersionEntry,
    { start, stop, end }: IImmersionClock,
    profile: IWristProfile | IFootProfile,
  ): IAutoMovieMotionHumanPreparedPart {
    const { time, hips, hipsAt, velocity }: IImmersionEntry = entry;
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
      : wristGap(entry.posture, profile.markers, profile.wristHeight);
    const duration: number = stop - time;
    const clearance: number = gap + AutoMovieEngineFilmTolerance.SITE;
    least("immersion duration", duration, (2 * clearance) / -velocity.y, "s");

    const posture: IAutoMovieMotionHumanPosture =
      profile.lead === "foot" ? entry.posture : fixedShape(entry.posture);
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

  function wristGap(
    posture: IAutoMovieMotionHumanPosture,
    markers: IAutoMovieResolvedBones,
    wristHeight: number,
  ): number {
    if (Object.values(posture.digits ?? {}).some((goal) => goal !== undefined))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "shape",
        value: "digit goal",
        reason: "the fixed entry shape needs direct joint angles",
        fix: "key the digits with direct angles before lining up for entry",
      });
    let highest: number = wristHeight;
    for (const marker of markers) {
      if (marker === undefined) continue;
      const height: number = marker.worldPosition.y;
      if (height < wristHeight)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "shape",
          value: height - wristHeight,
          reason: "a body marker is below the leading wrist",
          fix: "key an entry shape with a wrist below the hips, head and feet",
        });
      highest = Math.max(highest, height);
    }
    return highest - wristHeight;
  }

  /** Fold a fixed turn into the direct shape before a world translation. */
  function fixedShape(key: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture {
    const posture: IAutoMovieMotionHumanPosture = structuredClone(key);
    if (posture.rotation !== undefined) {
      const placed: ReturnType<typeof turnHumanPosture> = turnHumanPosture(
        posture,
      );
      Object.assign(posture, humanPostureHeadingAngles(placed.rotation));
      posture.root = placed.position;
      delete posture.rotation;
    }
    return posture;
  }

  type IImmersionEntry = Pick<
    IAutoMovieMotionHumanFlight.IWaterEntryPrepared,
    "time" | "posture" | "hips" | "velocity" | "hipsAt" | "event"
  >;

  interface IImmersionClock {
    start: number;
    stop: number;
    end: number;
  }

  interface IWristProfile {
    lead: "wrist";
    markers: IAutoMovieResolvedBones;
    wristHeight: number;
  }

  interface IFootProfile {
    lead: "foot";
    highestGap: number;
    startHips: IAutoMovieVector3;
    rootFromHips: IAutoMovieVector3;
    admitStop(root: IAutoMovieVector3, time: number): void;
  }
}
