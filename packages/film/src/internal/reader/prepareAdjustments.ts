import {
  AutoMovieGeometryAnimationChannelsOperations,
  AutoMovieGeometryKeyframesOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieTrack,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";

const { SHOT_CHANNELS, prepareChannelWriter, resolveChannel } =
  AutoMovieGeometryAnimationChannelsOperations;
const { ClipPlaybackInputError, prepareSampleClip } = AutoMovieGeometryKeyframesOperations;

/**
 * Bind what the operator turns while a shot runs.
 *
 * A track that moves nothing, that moves what an earlier one moves already, or whose keys
 * cannot be read is left out and told once. Null remains where nothing is turned.
 */
export function prepareAdjustments(
  { lens, exposure, adjustments = [] }: Pick<IBinding["shot"], "lens" | "exposure" | "adjustments">,
  duration: number,
): IFilmResult<IReader, IReader | null> {
  const rest: IState = { lens, exposure };
  const found: IFindings = { errors: [], warnings: [] };
  const turned: Set<string> = new Set();
  const acceptedTracks: IAutoMovieTrack[] = [];
  const acceptedTargets: Extract<
    ReturnType<typeof resolveChannel>,
    { readonly type: "target" }
  >[] = [];
  for (
    const [i, { channel, times, values, interpolation }] of
    adjustments.entries()
  ) {
    function tell(
      segments: readonly string[],
      value: unknown,
      expected: string,
      reason: string,
    ): void {
      found.errors.push(
        filmFinding(
          "film.prepare",
          "optics",
          ["adjustments", i, ...segments],
          value,
          expected,
          `${reason} The number stays as the shot states it.`,
          "Correct this track of the shot.",
        ),
      );
    }
    const track: IAutoMovieTrack = {
      channel: { ...channel },
      times: [...times],
      values: [...values],
      interpolation,
    };
    const target: ReturnType<typeof resolveChannel> = resolveChannel(
      rest,
      SHOT_CHANNELS,
      track,
    );
    if (target.type !== "target") {
      tell(
        ["channel"],
        channel,
        "The address of a number of the lens or of the exposure",
        `The track ${target.reason}.`,
      );
      continue;
    }
    const address: string = target.path.join("/");
    if (turned.has(address)) {
      tell(
        ["channel"],
        channel,
        "One track for each number",
        `An earlier track turns "${target.key}".`,
      );
      continue;
    }
    let clip: ReturnType<typeof prepareSampleClip>;
    try {
      clip =
        prepareSampleClip({ id: address, name: null, duration, loop: "none", tracks: [track] });
    } catch (error: unknown) {
      if (!(error instanceof ClipPlaybackInputError)) throw error;
      tell(
        [],
        error.value,
        "Increasing shot seconds inside the shot with one sample for each",
        `${error.message}.`,
      );
      continue;
    }
    const { min, inclusiveMin } = target.field.bounds;
    const outside: number | undefined = times.find((time): boolean => {
      const [value] = clip.sample(time)[0]!.value;
      return inclusiveMin ? value! < min : value! <= min;
    });
    if (outside !== undefined) {
      tell(
        ["values"],
        values,
        `${inclusiveMin ? "No key below" : "Every key above"} ${min}`,
        `"${target.key}" has no such value at ${outside} s.`,
      );
      continue;
    }
    turned.add(address);
    acceptedTracks.push(track);
    acceptedTargets.push(target);
  }
  const hasSteps = acceptedTracks.some((track) => track.interpolation === "step");
  const onlySteps = hasSteps && acceptedTracks.every((track) => track.interpolation === "step");
  const combined: ReturnType<typeof prepareSampleClip> | null =
    acceptedTracks.length > 0
      ? prepareSampleClip({
          id: "adjustments",
          name: null,
          duration,
          loop: "none",
          tracks: acceptedTracks,
        })
      : null;
  return conclude<IReader | null>(
    combined
      ? (second, side) => {
          // Continuous tracks reach the exact key even when the prior double is another key.
          const before = hasSteps && side === "left" && second > 0
            ? combined.sample(AutoMovieGeometryMath.adjacentFloat64(second, false))
            : null;
          const samples = before && onlySteps ? before : combined.sample(second);
          const write = prepareChannelWriter(rest);
          let state: IState = rest;
          for (let i: number = 0; i < acceptedTargets.length; ++i) {
            const row = before && acceptedTracks[i]!.interpolation === "step" ? before : samples;
            state = write(acceptedTargets[i]!, row[i]!.value);
          }
          return state;
        }
      : null,
    found,
  );
}

/** The lens and the exposure of a shot. */
type IState = Pick<IBinding["shot"], "lens" | "exposure">;

type IReader = (second: number, side?: AutoMovieCompilerSide) => IState;
