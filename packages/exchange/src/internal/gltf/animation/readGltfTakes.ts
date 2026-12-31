import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import type { IGltfStructure } from "../IGltfStructure";
import { object } from "../properties/object";
import { optionalName } from "../properties/optionalName";
import { requiredArray } from "../properties/requiredArray";
import { readAnimationChannel } from "./readAnimationChannel";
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
): IAutoMovieClip[] {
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
      const clocks: Map<unknown, number[] | string> = new Map();
      const moved: Set<string> = new Set<string>();
      const tracks: IAutoMovieTrack[] = channels.flatMap(
        (channel: unknown, place: number): IAutoMovieTrack[] => {
          if (includeNodes !== undefined && typeof channel === "object" && channel !== null) {
            const target: unknown = (channel as Record<string, unknown>).target;
            if (typeof target === "object" && target !== null) {
              const targetRec = target as Record<string, unknown>;
              if (
                targetRec.path === "pointer" ||
                (typeof targetRec.node === "number" &&
                  !includeNodes.has(targetRec.node))
              )
                return [];
            }
          }
          return takePart(
            findings,
            (): IAutoMovieTrack[] => [
              readAnimationChannel({
                structure,
                channel,
                path: `${path}.channels[${place}]`,
                samplers,
                samplerPath: `${path}.samplers`,
                clocks,
                moved,
                findings,
              }),
            ],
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
