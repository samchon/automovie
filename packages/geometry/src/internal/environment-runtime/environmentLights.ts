import type {
  AutoMovieLightProperty, IAutoMovieEnvironmentAnchor, IAutoMovieEnvironmentLightSet, IAutoMovieLight,
} from "@automovie/interface";

import { animatedLightProperties } from "../animation-channels/animatedLightProperties";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { pathValue } from "../path-tree/pathValue";
import { of } from "../rigid-transforms/transform/of";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";

export function environmentLights(source: IEnvironmentInput["source"], state: IEnvironmentState): void {
  const entries: Map<string, IAutoMovieEnvironmentLightSet.IEmitter> = new Map();
  const anchors: IPathTree<string, IAutoMovieEnvironmentAnchor["frame"]> = { next: new Map() };
  for (const { path, frame } of state.anchors) pathNode(anchors, path).value = frame;
  for (const entry of source.entries) {
    const content = entry.content;
    if (content.type !== "light") continue;
    const frame = pathValue(anchors, [entry.id])!;
    const light: IAutoMovieLight = { ...content.light, id: entry.id, transform: of(frame.position, frame.rotation) };
    const channels: IAutoMovieEnvironmentLightSet.IChannel[] = [];
    const properties: readonly AutoMovieLightProperty[] = [
      "intensity", "color", "range", "coneAngle", "width", "height", "position", "rotation",
    ];
    for (const property of properties) {
      const channel = animatedLightProperties[property];
      if (channel.carries(light.type)) channels.push({ property, valueType: channel.valueType, bounds: channel.bounds });
    }
    let practical: IAutoMovieEnvironmentLightSet.IPractical | null = null;
    const socket = content.practical;
    if (socket) {
      const placed = state.layout.placements.find((p) => p.entryId === socket.entryId && p.path.length === 1);
      const part = placed?.model?.model.parts.find((p) => p.id === socket.partId);
      const mount = pathValue(anchors, [socket.entryId, socket.affordanceId]);
      if (!placed || !part || !mount || part.material !== socket.materialId || !placed.anchoredParts.includes(part.id))
        throw new RangeError(`Unresolved practical light ${entry.id}`);
      practical = { ...socket, entryId: placed.id, frame: mount };
    }
    const emitter: IAutoMovieEnvironmentLightSet.IEmitter = { light, channels, practical };
    entries.set(entry.id, emitter);
    state.lights.push(emitter);
  }
  for (const set of source.lightSets ?? []) {
    if (new Set(set.entries).size !== set.entries.length || state.sets.some((s) => s.id === set.id))
      throw new RangeError(`Repeated light selection ${set.id}`);
    state.sets.push({ id: set.id, image: set.image, lights: set.entries.map((id: string) => {
      const light = entries.get(id);
      if (!light) throw new RangeError(`Missing emitter ${id}`);
      return light;
    }) });
  }
}
