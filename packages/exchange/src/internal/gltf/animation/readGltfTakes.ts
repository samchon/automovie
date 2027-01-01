import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import type { IGltfStructure } from "../IGltfStructure";
import { object } from "../properties/object";
import { optionalName } from "../properties/optionalName";
import { requiredArray } from "../properties/requiredArray";
import type { IReadAnimationChannelProps } from "./IReadAnimationChannelProps";
import { prepareAnimationClock } from "./prepareAnimationClock";
import { readAnimationChannel } from "./readAnimationChannel";
import { readAnimationTimes } from "./readAnimationTimes";
import { readGltfClipDuration } from "./readGltfClipDuration";

/**
 * Reads each animation as one clip of node tracks, in source order.
 *
 * Every track owns its values, and the tracks of a clip on one clock share its key
 * times. A channel that breaks the format, or that moves no node property, as an
 * extension may declare, is left out with a finding. Weights are kept for a node without
 * morph targets too, because a motion file may leave the mesh out.
 *
 * @reference Khronos glTF 2.0 specification, section 3.11 "Animations".
 */
export function readGltfTakes(
  structure: IGltfStructure,
  findings: IAutoMovieGltfInspection.IFinding[],
  includeNodes?: ReadonlySet<number>,
  readPointer?: (props: IReadAnimationChannelProps) => IAutoMovieTrack[],
): IAutoMovieClip[] {
  const readClock = prepareAnimationClock(
    (input: unknown, path: string): number[] =>
      readAnimationTimes(structure.source, input, path),
  );
  return structure.animations.map(
    (value: unknown, index: number): IAutoMovieClip => {
      const path: string = `animations[${index}]`;
      const animation: Record<string, unknown> = object(value, path);
      const channels: unknown[] = takePart(
        findings,
        (): unknown[] => {
          const listed: unknown[] = requiredArray(
            animation.channels,
            `${path}.channels`,
          );
          if (listed.length === 0)
            throw new ImportFault(`${path}.channels`, "The list is empty.");
          return listed;
        },
        [],
        "The clip moves nothing.",
      );
      const samplers: unknown[] = takePart(
        findings,
        (): unknown[] => requiredArray(animation.samplers, `${path}.samplers`),
        [],
        "No channel finds its keys.",
      );
      const clock: IReadAnimationChannelProps["clock"] = (input: unknown, at: string): number[] =>
        readClock(input, at, index);
      const moved: Set<string> = new Set<string>();
      const tracks: IAutoMovieTrack[] = channels.flatMap(
        (channel: unknown, place: number): IAutoMovieTrack[] => {
          const props: IReadAnimationChannelProps = {
            structure,
            channel,
            path: `${path}.channels[${place}]`,
            samplers,
            samplerPath: `${path}.samplers`,
            take: index,
            clock,
            moved,
            findings,
          };
          return takePart(
            findings,
            (): IAutoMovieTrack[] => {
              if (includeNodes !== undefined) {
                const target: Record<string, unknown> = object(
                  object(channel, props.path).target,
                  `${props.path}.target`,
                );
                if (readPointer && (
                  target.path === "pointer" ||
                  (typeof target.extensions === "object" &&
                    target.extensions !== null &&
                    Object.hasOwn(target.extensions, "KHR_animation_pointer"))
                ))
                  return readPointer(props);
                if (typeof target.node === "number" && !includeNodes.has(target.node))
                  return [];
              }
              return [readAnimationChannel(props)];
            },
            [],
            `Channel ${place} of the clip was left out.`,
          );
        },
      );
      return {
        id: `clip_${index}`,
        name: optionalName(animation.name, path, findings),
        duration: readGltfClipDuration(tracks),
        loop: "none",
        tracks,
      };
    },
  );
}
