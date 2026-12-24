import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameLoose,
} from "@automovie/interface";

import type { IBaseRead } from "./IBaseRead";
import type { ITimed } from "./ITimed";
import { isSameFrame } from "./isSameFrame";
import { locateStatement } from "./locateStatement";
import { speedsAsked } from "./speedsAsked";

/**
 * List every frame on a loose part that statements read from the played movement, each once.
 *
 * One inside of a frame of another movement belongs to that one and is not among them.
 */
export function listLooseReads(
  { staging }: Pick<ITimed, "staging">,
): readonly ILooseRead[] {
  const reads: ILooseRead[] = [];
  for (const resolved of staging.statements) {
    const speeds: IBaseRead.ISpeeds = speedsAsked(resolved);
    const walk = (frame: IAutoMovieResolvedFrame): void => {
      if (frame.type === "derived") {
        if (frame.rule.type !== "base") frame.of.forEach(walk);
        return;
      }
      if (frame.type !== "loose") return;
      const index: number = reads.findIndex((one) =>
        isSameFrame(one.frame, frame),
      );
      if (index === -1)
        reads.push({ frame, segments: locateStatement(staging.staging.statements, resolved.address), speeds });
      else reads[index] =
        { ...reads[index]!, speeds: speedsAsked.both(reads[index]!.speeds, speeds) };
    };
    resolved.frames.forEach(walk);
  }
  return reads;
}

/** A frame on a loose part of the played movement, with the first statement that reads it. */
interface ILooseRead extends Pick<IBaseRead, "segments" | "speeds"> {
  /** The frame. */
  readonly frame: IAutoMovieResolvedFrameLoose;
}
