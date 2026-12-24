import {
  AutoMovieGeometryMatrix4,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieChannelLimit,
  IAutoMovieMatrix4,
  IAutoMovieNode,
  IAutoMovieQuaternion,
  IAutoMovieResolveViolation,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { TARGET_TOLERANCE } from "./TARGET_TOLERANCE";

/**
 * Bind the limits of node transforms, to compare them with what the drivers of
 * the world wrote after the limits had clamped the sampled values.
 *
 * Each call reads the local transform of a limited node from its world matrix
 * and that of its parent. A component is told where a driver moved it and it
 * stands beyond its bound, both by more than the accuracy of a chain. It is not
 * clamped, because the drawn pose is the driver's.
 */
export function prepareDrivenBreaches(
  limits: readonly {
    readonly limit: IAutoMovieChannelLimit;
    readonly profile: string | null;
    readonly key: string;
  }[],
  nodesById: ReadonlyMap<string, IAutoMovieNode>,
): (
  world: ReadonlyMap<string, number[]>,
  localById: ReadonlyMap<string, IAutoMovieTransform>,
) => IAutoMovieResolveViolation[] {
  const rows = limits.flatMap(({ limit, profile, key }) => {
    const { channel } = limit;
    if (channel.kind !== "node" || channel.path === "weights") return [];
    const node: IAutoMovieNode | undefined = nodesById.get(channel.node);
    return node === undefined
      ? []
      : [
          {
            limit,
            profile,
            key,
            node: node.id,
            parent: node.parent,
            path: channel.path,
          },
        ];
  });
  return (world, localById) =>
    rows.flatMap(({ limit, profile, key, node, parent, path }) => {
      const before: number[] = listComponents(localById.get(node)!, path);
      const driven: number[] = listComponents(
        localOf(world.get(node)!, parent === null ? undefined : world.get(parent)),
        path,
      );
      // A quaternion and its negative are one attitude.
      if (
        path === "rotation" && before.reduce((sum, value, i) => sum + value * driven[i]!, 0) < 0
      )
        driven.forEach((value, i) => (driven[i] = -value));
      const tolerance: number = path === "rotation" ? HALF_ANGLE : TARGET_TOLERANCE;
      return driven.flatMap((
        actual,
        component,
      ): IAutoMovieResolveViolation[] => {
        if (Math.abs(actual - before[component]!) <= tolerance) return [];
        const least: number | null = limit.min?.[component] ?? null;
        const most: number | null = limit.max?.[component] ?? null;
        const found = least !== null && actual < least - tolerance
          ? { bound: "min" as const, limit: least }
          : most !== null && actual > most + tolerance
            ? { bound: "max" as const, limit: most }
            : null;
        return found === null
          ? []
          : [{ component, ...found, actual, channel: key, ...(profile === null ? {} : { profile }), open: true }];
      });
    });
}

/** The accuracy of a joint, 0.001 rad, in a component of its unit quaternion. */
const HALF_ANGLE: number = 0.0005;

function localOf(
  own: number[],
  parent: number[] | undefined,
): IAutoMovieTransform {
  const { position, rotation, scale }: IAutoMovieMatrix4.IDecomposeResult = AutoMovieGeometryMatrix4.decompose(
    own,
  );
  if (parent === undefined) return { translation: position, rotation, scale };
  const base: IAutoMovieMatrix4.IDecomposeResult = AutoMovieGeometryMatrix4.decompose(
    parent,
  );
  const back: IAutoMovieQuaternion = {
    x: -base.rotation.x,
    y: -base.rotation.y,
    z: -base.rotation.z,
    w: base.rotation.w,
  };
  const divide = (value: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: value.x / base.scale.x,
    y: value.y / base.scale.y,
    z: value.z / base.scale.z,
  });
  return {
    translation: divide(
      AutoMovieGeometryQuaternion.rotateVector(
        back,
        AutoMovieGeometryVector3.subtract(position, base.position),
      ),
    ),
    rotation: AutoMovieGeometryQuaternion.multiply(back, rotation),
    scale: divide(scale),
  };
}

function listComponents(
  local: IAutoMovieTransform,
  path: "translation" | "rotation" | "scale",
): number[] {
  if (path === "rotation")
    return [local.rotation.x, local.rotation.y, local.rotation.z, local.rotation.w];
  const { x, y, z }: IAutoMovieVector3 = local[path];
  return [x, y, z];
}
