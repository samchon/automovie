import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { readPartProducts } from "./readPartProducts";

/** Metres within which both sides meet, for the rounding of two turns the other way round. */
const DISTANCE = 1e-9;

/**
 * The public ports that a mirror of the part's rig puts elsewhere than the pose of the other side.
 *
 * @param state Values of the public controls, of which the mirror gives those of the other side.
 */
export function listMirrorMisses(
  compiler: AutoMovieCompiler,
  part: IAutoMoviePartAssembly,
  state: Readonly<Record<string, number>>,
): readonly string[] {
  const own = readPartProducts(compiler, part, state);
  const misses: string[] = [];
  for (const { id, map, parts, values } of own.symmetries ?? []) {
    if (map.type !== "mirror") continue;
    const image = (name: string, of: "frame" | "coordinate"): string =>
      parts.find((row) => row.from === name && (row.of ?? of) === of)?.to ??
      parts.find((row) => row.to === name && (row.of ?? of) === of)?.from ??
      name;
    const mirrored = Object.fromEntries(Object.entries(state).map(([control, value]) => {
      const law = values.find(({ coordinate }) => coordinate.of === control);
      return [image(control, "coordinate"), (law?.factor ?? 1) * value + (law?.offset ?? 0)];
    }));
    const other = readPartProducts(compiler, part, mirrored);
    for (const [port, { xyz }] of Object.entries(own.ports ?? {})) {
      const across = other.ports?.[image(port, "frame")]?.xyz;
      const { point, normal } = map;
      const away = 2 * (
        (xyz[0] - point.x) * normal.x + (xyz[1] - point.y) * normal.y + (xyz[2] - point.z) * normal.z
      );
      const [x, y, z] = [
        xyz[0] - away * normal.x, xyz[1] - away * normal.y, xyz[2] - away * normal.z,
      ];
      if (
        across === undefined ||
        Math.hypot(across[0] - x, across[1] - y, across[2] - z) > DISTANCE
      )
        misses.push(`${id}: ${port}`);
    }
  }
  return misses;
}
