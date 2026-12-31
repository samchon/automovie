import type {
  AutoMovieModelMaterial,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareClipConvexPlan } from "../primitive-meshing/prepareClipConvexPlan";
import { inverse } from "../rotation/quaternion/inverse";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { cross, dot, normalize, subtract } from "../vectors/vector3";
import type { IEnvironmentState } from "./IEnvironmentState";
import { facingArea } from "./facingArea";
import { planPieces } from "./planPieces";

/** Index on the first read. A split opening shares one projection per placement and wall normal. */
export function prepareRoomFaces(
  { layout, drawings, rooms }: Pick<IEnvironmentState, "layout" | "drawings" | "rooms">,
): (spaceId: string) => IAutoMovieEnvironmentRoomFace[] {
  type Face = IAutoMovieEnvironmentRoomFace;
  type V = IAutoMovieVector3;
  let bySpace: Map<string, typeof rooms[number]> | undefined;
  let placements: Map<string, typeof layout.placements[number]> | undefined;
  let models: Map<string, typeof drawings[number]["model"]> | undefined;
  const projections = new Map<string, ReturnType<typeof project>>();
  const measured = new Map<string, Face[]>();
  return (spaceId) => {
    const known = measured.get(spaceId);
    if (known) return known;
    bySpace ??= new Map(rooms.map((row) => [row.spaceId, row]));
    const room = bySpace.get(spaceId);
    if (!room) return [];
    const faces = room.faces.map((face) => ({
      ...face,
      openings: face.openings.map((opening) => ({
        ...opening,
        fill: measure(opening.placement, face.normal, opening.outline),
      })),
    }));
    measured.set(spaceId, faces);
    return faces;
  };

  function measure(id: string | null, normal: V, outline: readonly V[]): IAutoMovieEnvironmentRoomFace.IFill[] {
    if (id === null) return [];
    const key = JSON.stringify([id, normal.x, normal.y, normal.z]);
    let read = projections.get(key);
    if (!read) {
      read = project(id, normal);
      projections.set(key, read);
    }
    return read(outline);
  }

  function project(id: string, normal: V): (outline: readonly V[]) => IAutoMovieEnvironmentRoomFace.IFill[] {
    placements ??= new Map(layout.placements.map((row) => [row.id, row]));
    models ??= new Map(drawings.map((row) => [row.placement, row.model]));
    const { frame, model } = placements.get(id)!;
    const { surfaces, substances, material } = model!.model;
    const turn = inverse(frame.rotation);
    const direction: V = rotateVector(turn, normal);
    const right: V = normalize(cross(Math.abs(direction.y) < 0.5
      ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 }, direction));
    const up: V = cross(direction, right);
    const flat = (p: V): V => ({ x: dot(p, right), y: 0, z: dot(p, up) });
    const parts = models.get(id)!.parts.map((part) => {
      const name = Object.hasOwn(surfaces, part.id) ? surfaces[part.id] ?? material : material;
      const substance: AutoMovieModelMaterial | null = name !== null && substances && Object.hasOwn(substances, name)
        ? substances[name] ?? name : name;
      return { substance, area: facingArea(part, flat) };
    });
    return (outline) => {
      const ring = outline.map((p) => flat(rotateVector(turn, subtract(p, frame.position))));
      const clips = planPieces(ring).map(prepareClipConvexPlan);
      const areas = new Map<AutoMovieModelMaterial | null, number>();
      for (const { substance, area } of parts)
        areas.set(substance, (areas.get(substance) ?? 0) + area(clips));
      return [...areas].map(([material, area]) => ({ material, area }));
    };
  }
}
