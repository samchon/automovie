import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { inverse, prepareCompose, preparePoint } from "../rigid-transforms/rigidTransform";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { environmentFrame } from "./environmentFrame";

/**
 * Move resolved occurrences before lowering their world products. The root
 * already contributes its own frame during lowering. A posture's explicit
 * carrier frame, in contrast, is already in world coordinates.
 */
export function moveRidingInputs(
  input: IEnvironmentInput,
  layout: IAutoMovieCompiledEnvironment,
  delta: Parameters<IAutoMovieCompilerEnvironment.IRidingReader["read"]>[1],
): IEnvironmentInput {
  const root = input.source.frame;
  const relative = root && prepareCompose(inverse(root));
  const local = new Map<IAutoMovieRigidTransform, ReturnType<typeof prepareCompose>>();
  function change(path: readonly string[]) {
    const shift = delta(path);
    if (!shift) return undefined;
    let apply = local.get(shift);
    if (!apply) {
      apply = prepareCompose(root && relative ? relative(prepareCompose(shift)(root)) : shift);
      local.set(shift, apply);
    }
    return apply;
  }
  function move<T extends { readonly path: readonly string[]; readonly frame?: IAutoMovieRigidTransform }>(item: T): T {
    const apply = change(item.path);
    return apply ? { ...item, frame: apply(item.frame ?? environmentFrame()) } : item;
  }
  function movePart(part: IEnvironmentInput.IPart): IEnvironmentInput.IPart {
    const apply = change(part.path);
    if (!apply) return part;
    const frame = apply(part.frame);
    const { installation } = part;
    if (!installation) return { ...part, frame };
    // The wall cut and model travel together. The mount in model coordinates stays fixed.
    const { translation, rotation, scale } = installation.worldFrame;
    const wall = apply({ position: translation, rotation });
    const worldFrame = { translation: wall.position, rotation: wall.rotation, scale };
    return {
      ...part,
      frame,
      installation: {
        ...installation,
        worldFrame,
        mountWorldFrame: worldFrame,
        modelWorldFrame: {
          translation: frame.position, rotation: frame.rotation, scale: installation.modelWorldFrame.scale,
        },
      },
    };
  }
  const postures = input.postures && new Map(input.postures);
  let changedPostures = false;
  if (postures?.size) for (const { id, path } of layout.placements) {
    const posture = postures.get(id);
    if (!posture?.frame) continue;
    const shift = delta(path);
    if (shift) {
      changedPostures = true;
      postures.set(id, { ...posture, frame: prepareCompose(shift)(posture.frame) });
    }
  }
  const moved: IEnvironmentInput = {
    ...input,
    key: undefined,
    ...(postures && { postures }),
    ...(input.parts && { parts: input.parts.map(movePart) }),
    ...(input.layouts && { layouts: input.layouts.map(move) }),
    ...(input.ways && { ways: input.ways.map((way) => {
      const apply = change(way.path);
      return apply ? { ...way, track: { ...way.track, frame: apply(way.track.frame) } } : way;
    }) }),
    ...(input.spaceStationAnchors && { spaceStationAnchors: input.spaceStationAnchors.map(move) }),
    ...(input.spaceStations && { spaceStations: input.spaceStations.map((group) => {
      const apply = change(group.spacePath);
      if (!apply) return group;
      const point = preparePoint(apply(environmentFrame()));
      return { ...group, stations: group.stations.map((station) =>
        station.focus !== undefined && !Array.isArray(station.focus)
          ? { ...station, focus: point(station.focus as IAutoMovieVector3) } : station) };
    }) }),
  };
  return local.size || changedPostures ? moved : input;
}
