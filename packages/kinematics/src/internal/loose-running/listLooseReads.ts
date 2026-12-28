import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameLoose,
} from "@automovie/interface";

import { locateStatement } from "../finding-placing/locateStatement";
import type { IBaseRead } from "../frame-moving/IBaseRead";
import { isSameFrame } from "../frame-moving/isSameFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { speedsAsked } from "../target-solving/speedsAsked";

/**
 * List every frame on a loose part that statements read from the played movement, each once.
 *
 * One inside of a frame of another movement belongs to that one and is not among them.
 */
export function listLooseReads(
  { staging }: Pick<ITimed, "staging">,
): readonly ILooseRead[] {
  const reads: ILooseRead[] = [];
  const byBodySite: Map<number, Map<number, number[]>> = new Map();
  for (const resolved of staging.statements) {
    const speeds: IBaseRead.ISpeeds = speedsAsked(resolved);
    const walk = (frame: IAutoMovieResolvedFrame): void => {
      if (frame.type === "derived") {
        if (frame.rule.type !== "base") frame.of.forEach(walk);
        return;
      }
      if (frame.type !== "loose") return;
      let bySite: Map<number, number[]> | undefined = byBodySite.get(frame.body);
      let bucket: number[] | undefined = bySite?.get(frame.site);
      let index: number = -1;
      if (bucket !== undefined) {
        for (let i: number = 0; i < bucket.length; ++i) {
          const candidate: number = bucket[i]!;
          if (isSameFrame(reads[candidate]!.frame, frame)) {
            index = candidate;
            break;
          }
        }
      }
      if (index === -1) {
        const nextIndex: number = reads.length;
        reads.push({ frame, segments: locateStatement(staging.staging.statements, resolved.address), speeds });
        if (bySite === undefined) {
          bySite = new Map();
          byBodySite.set(frame.body, bySite);
        }
        if (bucket === undefined) {
          bucket = [];
          bySite.set(frame.site, bucket);
        }
        bucket.push(nextIndex);
      } else {
        reads[index] =
          { ...reads[index]!, speeds: speedsAsked.both(reads[index]!.speeds, speeds) };
      }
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
