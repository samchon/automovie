import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

import type { IHumanLoftPreset } from "./IHumanLoftPreset";
import type { IHumanSurface } from "./IHumanSurface";
import { keepOuterSkin } from "./keepOuterSkin";

/**
 * Build the skin of one person: loft every part through its sketches, join and
 * cut the parts, and mesh the result once.
 *
 * @param sketches Every part that the assembly names, on the person, in millimetres: left, up and forward.
 */
export function buildHumanSurface(
  { assembly }: Pick<IHumanLoftPreset, "assembly">, sketches: Readonly<Record<string, AutoMovieGeometryLoftAssembly.ISketch>>,
): IHumanSurface {
  const compose = (node: IHumanLoftPreset.INode, mirrored: boolean): AutoMovieGeometryLoftAssembly.INode => {
    if (typeof node === "string") {
      const sketch: AutoMovieGeometryLoftAssembly.ISketch | undefined = sketches[node];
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
