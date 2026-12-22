import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

import type { IHumanLoftPreset } from "./IHumanLoftPreset";
import type { IHumanSurface } from "./IHumanSurface";
import { placeHumanLoftPart } from "./placeHumanLoftPart";

/**
 * Build the skin of one person: loft every part through its own sketches, join
 * and cut the parts, and mesh the result once.
 *
 * Other joints than the preset's carry the same sketches to another skeleton.
 */
export function buildHumanSurface(
  { parts, assembly, joints: drawn }: IHumanLoftPreset, joints: IHumanLoftPreset["joints"] = drawn,
): IHumanSurface {
  const sketches: Map<string, AutoMovieGeometryLoftAssembly.ISketch> = new Map();
  for (const name of Object.keys(parts)) sketches.set(name, placeHumanLoftPart(parts[name]!, joints));
  const compose = (node: IHumanLoftPreset.INode, mirrored: boolean): AutoMovieGeometryLoftAssembly.INode => {
    if (typeof node === "string") {
      const sketch: AutoMovieGeometryLoftAssembly.ISketch | undefined = sketches.get(node);
      if (!sketch) throw new RangeError(`Missing part: ${node}`);
      return { type: "part", name: mirrored ? `${node}.right` : node, sketch, mirrored };
    }
    if (node.type === "pair") return {
      type: "union", radius: node.radius, children: [compose(node.child, false), compose(node.child, true)],
    };
    if (node.type === "inlay") {
      const [body, region, inlay] = node.children;
      return { ...node, children: [compose(body, mirrored), compose(region, mirrored), compose(inlay, mirrored)] };
    }
    return {
      ...node, children: node.type === "merge" ? pieces(node, mirrored) : node.children.map((child) => compose(child, mirrored)),
    };
  };
  // All pieces of one skin merge at once. A nested merge would lose the trust of its pieces.
  const pieces = (node: IHumanLoftPreset.INode, mirrored: boolean): AutoMovieGeometryLoftAssembly.INode[] => {
    if (typeof node === "string" || node.type === "inlay") return [compose(node, mirrored)];
    if (node.type === "pair") return [...(mirrored ? [] : pieces(node.child, false)), ...pieces(node.child, true)];
    return node.type === "merge" ? node.children.flatMap((child) => pieces(child, mirrored)) : [compose(node, mirrored)];
  };
  const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh(compose(assembly, false));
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
  return { ...mesh, positions: turn(mesh.positions, 0.001), normals: turn(mesh.normals, 1) };
}
