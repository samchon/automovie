import type { IAutoMovieShotReader } from "@automovie/interface";

import { publish } from "../diagnostics/publish";
import { refuse } from "../diagnostics/refuse";
import { displayTime } from "../edit-clock/displayTime";
import type { IShotReader } from "./IShotReader";
import { publishView } from "./publishView";
import { readBatch } from "./readBatch";

/** The reader of a shot that callers outside film get. */
export function displayShot(reader: IShotReader): IAutoMovieShotReader {
  const start: number = displayTime(reader.binding.range.start);
  const end: number = displayTime(reader.binding.range.end);
  function read(second: number): ReturnType<IAutoMovieShotReader["read"]> {
    if (second < start || second >= end) return refuse("film.display", "presentation", ["filmSecond"], second,
      "An instant inside the half-open film interval", "The instant lies outside the shot.", "Select an earlier film instant.");
    const result: ReturnType<IAutoMovieShotReader["read"]> = publish(
      reader.read(second),
    );
    return result.success
      ? { ...result, value: publishView(result.value) }
      : result;
  }
  return {
    type: "shot",
    shotId: reader.binding.shot.id,
    interval: { start, end },
    read,
    batch: (
      seconds: readonly number[],
    ): ReturnType<IAutoMovieShotReader["batch"]> =>
      readBatch(seconds, read),
  };
}
