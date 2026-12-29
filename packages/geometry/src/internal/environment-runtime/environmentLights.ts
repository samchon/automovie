import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentEmitter,
  IAutoMovieEnvironmentLightSet,
  IAutoMovieLight,
} from "@automovie/interface";

import { CHANNEL_SHAPES } from "../animation-channels/CHANNEL_SHAPES";
import { LIGHT_CHANNELS } from "../animation-channels/LIGHT_CHANNELS";
import { detachModelData } from "../model-runtime/detachModelData";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { pathValue } from "../path-tree/pathValue";
import { of } from "../rigid-transforms/transform/of";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { scaleEnvironmentLight } from "./scaleEnvironmentLight";

/** Collect the lights that stand, and the sets of them. */
export function environmentLights(
  source: IEnvironmentInput["source"], state: IEnvironmentState, report: (
    fault: EnvironmentFault,
  ) => void,
  name: (id: string) => string = (id) => id,
  scale: number = 1,
  fixedInModel?: (placement: string, part: string) => boolean,
): void {
  const entries: Map<string, IAutoMovieEnvironmentLightSet.IEmitter> = new Map();
  const anchors: IPathTree<string, IAutoMovieEnvironmentAnchor["frame"]> = {
    next: new Map(),
  };
  for (const { path, frame } of state.anchors)
    pathNode(anchors, path).value =
    frame;
  const seen = new Set<string>();
  for (const entry of source.entries) {
    const content = entry.content;
    // Of several entries of one name the first stands.
    if (seen.has(entry.id)) continue;
    seen.add(entry.id);
    if (content.type !== "light") continue;
    const frame = pathValue(anchors, [entry.id]);
    if (!frame) continue;
    const detached: IAutoMovieEnvironmentEmitter["light"] =
      detachModelData<IAutoMovieEnvironmentEmitter["light"]>(content.light);
    const emission: IAutoMovieEnvironmentEmitter["light"] =
      scale !== 1 ? scaleEnvironmentLight(detached, scale) : detached;
    const light: IAutoMovieLight = {
      ...emission,
      id: name(entry.id),
      transform: of(frame.position, frame.rotation),
    };
    const channels: IAutoMovieEnvironmentLightSet.IChannel[] = [];
    for (const [property, field] of Object.entries(LIGHT_CHANNELS[light.type]))
      if (field.type === "value")
        channels.push({ property, valueType: CHANNEL_SHAPES[field.value], bounds: field.bounds });
    let practical: IAutoMovieEnvironmentLightSet.IPractical | null = null;
    const socket = content.practical;
    if (socket) {
      const placed = state.layout.placements.find(
        (p) => p.entryId === socket.entryId && p.path.length === 1,
      );
      const part = placed?.model?.model.parts.find(
        (p) => p.id === socket.partId,
      );
      const mount = pathValue(anchors, [socket.entryId, socket.affordanceId]);
      if (
        !placed ||
        !part ||
        !mount ||
        part.material !== socket.materialId ||
        (!placed.anchoredParts.includes(part.id) && !fixedInModel?.(placed.id, part.id))
      )
        report(new EnvironmentFault(["entries", entry.id, "content", "practical"], `Unresolved practical light ${entry.id}`));
      else practical = { ...socket, entryId: placed.id, frame: mount };
    }
    const emitter: IAutoMovieEnvironmentLightSet.IEmitter = {
      light,
      channels,
      practical,
    };
    entries.set(entry.id, emitter);
    state.lights.push(emitter);
  }
  for (const [index, set] of (source.lightSets ?? []).entries()) {
    const at = ["lightSets", index];
    const members = new Set(set.entries);
    const repeated: boolean = state.sets.some((s) => s.id === name(set.id));
    if (repeated || members.size !== set.entries.length)
      report(new EnvironmentFault(at, `Repeated light selection ${set.id}`));
    if (repeated) continue;
    state.sets.push({
      id: name(set.id),
      image: set.image,
      lights: [...members].flatMap((id: string) => {
        const light = entries.get(id);
        if (!light)
          report(new EnvironmentFault([...at, "entries"], `Missing emitter ${id}`));
        return light ? [light] : [];
      }),
    });
  }
}
