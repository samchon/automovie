import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLoftPreset } from "./IHumanLoftPreset";
import type { IHumanSurface } from "./IHumanSurface";
import { keepOuterSkin } from "./keepOuterSkin";
import { placeHumanLoftPart } from "./placeHumanLoftPart";

/**
 * Build the skin of one person: loft every part through its own sketches, join
 * and cut the parts, and mesh the result once.
 *
 * @param carry New place of each drawn point on the person. Without it the drawn body is built.
 * @param own Parts of the assembly that stand on the person already, in millimetres of the skin's axes.
 */
export function buildHumanSurface(
  { parts, assembly, joints }: Pick<IHumanLoftPreset, "parts" | "assembly" | "joints">,
  carry: (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple = (point) => point,
  own: Readonly<Record<string, AutoMovieGeometryLoftAssembly.ISketch>> = {},
): IHumanSurface {
  const sketches: Map<string, AutoMovieGeometryLoftAssembly.ISketch> = new Map();
  const add = (
    name: string, { rows, start, end, ...rest }: AutoMovieGeometryLoftAssembly.ISketch,
    move: (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple,
  ): void => {
    sketches.set(name, {
      ...rest, rows: rows.map((row) => row.map(move)), ...(start && { start: move(start) }), ...(end && { end: move(end) }),
    });
  };
  for (const name of Object.keys(parts)) add(name, placeHumanLoftPart(parts[name]!, joints), carry);
  // Forward, up and right become left, up and forward.
  for (const name of Object.keys(own)) add(name, own[name]!, ([x, y, z]) => [-z, y, x]);
  const compose = (node: IHumanLoftPreset.INode, mirrored: boolean): AutoMovieGeometryLoftAssembly.INode => {
    if (typeof node === "string") {
      const sketch: AutoMovieGeometryLoftAssembly.ISketch | undefined = sketches.get(node);
      if (!sketch) throw new RangeError(`Missing part: ${node}`);
      return { type: "part", name: mirrored ? `${node}.right` : node, sketch, mirrored };
    }
    if (node.type === "pair") return {
      type: "union", radius: node.radius, children: [compose(node.child, false), compose(node.child, true)],
    };
    return { ...node, children: node.children.map((child) => compose(child, mirrored)) };
  };
  // The left side stands for both.
  const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh(compose(assembly, false), true);
  // Millimetres left, up, forward become metres forward, up, right.
  const turn = (source: Float64Array, scale: number): Float64Array => {
    const out: Float64Array = new Float64Array(source.length);
    for (let i = 0; i < source.length; i += 3) {
      out[i] = scale * source[i + 2]!;
      out[i + 1] = scale * source[i + 1]!;
      out[i + 2] = -scale * source[i]!;
    }
    return out;
  };
  return keepOuterSkin({ ...mesh, positions: turn(mesh.positions, 0.001), normals: turn(mesh.normals, 1) });
}
