import {
  AutoMovieGeometryMeshBuildingOperations as Mesh,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMotionMoved as Moved,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

// Apply the local displacement to fresh rest positions before part skinning.
// Neither physical shapes nor the rig nor another frame share the writes.
export function prepareLeggedSurfaces(
  subject: Pick<Reader.ISubject, "surfaces" | "bindings">,
) {
  const readers = subject.surfaces.map((mesh, i) => {
    const name = subject.bindings[i]!.mesh;
    const skin = mesh.partSkin;
    const width = skin?.influences ?? 4;
    // Each quadruped bar runs along local Y. Remove that component so a
    // breath expands the section without stretching its longitudinal axis.
    const bars = skin?.binds.map(({ translation, rotation }) => ({
      translation, axis: Q.rotateVector(rotation, { x: 0, y: 1, z: 0 }),
    }));
    return ({ breath, twitches }: Moved.ISkin): IAutoMovieMesh => {
      const rib = breath?.expansion ? (skin?.joints.indexOf(breath.ribcage) ?? -1) : -1;
      const widen = breath?.nostrils.includes(name) ? breath.widening : 0;
      if (!widen && rib < 0 && !(skin && twitches.length)) return mesh;
      const positions = Array.from(mesh.positions);
      const bar = bars?.[rib];
      const touches = skin ? twitches.map(({ centre, slide, offset }) => {
        const length = V.length(offset);
        const direction = length ? V.scale(offset, 1 / length) : { x: 0, y: -1, z: 0 };
        return { centre, slide, direction, radius: length || slide };
      }) : [];
      for (let j = 0, k = 0; j < positions.length; j += 3, k += width) {
        const point = { x: positions[j]!, y: positions[j + 1]!, z: positions[j + 2]! };
        let placed: Vector = widen ? V.scale(point, 1 + widen) : point;
        if (bar && skin && breath) {
          let weight = 0;
          for (let l = k; l < k + width; ++l)
            if (skin.boneIndices[l] === rib) weight += skin.weights[l]!;
          if (weight) {
            const arm = V.subtract(point, bar.translation);
            const radial = V.addScaled(arm, bar.axis, -V.dot(arm, bar.axis));
            if (V.length(radial))
              placed = V.addScaled(placed, V.normalize(radial), breath.expansion * weight);
          }
        }
        for (const { centre, slide, direction, radius } of touches) {
          const u = V.distance(point, centre) / radius;
          if (u >= 1) continue;
          const normal = mesh.normals ? { x: mesh.normals[j]!, y: mesh.normals[j + 1]!, z: mesh.normals[j + 2]! } : null;
          const tangent = normal ? V.addScaled(direction, normal, -V.dot(normal, direction)) : direction;
          if (V.length(tangent))
            placed = V.addScaled(placed, V.normalize(tangent), slide * (1 - u) ** 2 * (1 + 2 * u));
        }
        positions[j] = placed.x;
        positions[j + 1] = placed.y;
        positions[j + 2] = placed.z;
      }
      const normals = mesh.normals && !widen ? Mesh.meshOf(positions,
        Array.from(mesh.indices ?? { length: positions.length / 3 }, (
          index,
          row,
        ) => index ?? row)).normals : mesh.normals;
      return { ...mesh, positions, normals };
    };
  });
  return (skin: Moved.ISkin) => readers.map((read) => read(skin));
}
