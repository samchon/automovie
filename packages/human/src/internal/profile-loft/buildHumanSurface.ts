import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanSkinNode } from "./IHumanSkinNode";
import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import type { IHumanSurface } from "./IHumanSurface";
import { keepOuterSkin } from "./keepOuterSkin";

/**
 * Build the skin of one person: loft every part through its sketches, join and
 * cut the parts, and mesh the result once. The notes name each part that the
 * assembly leaves out, and faces of the mesh that lie turned over.
 *
 * @param sketches Every part that the assembly names, on the person, in millimetres: left, up and forward.
 */
export function buildHumanSurface(
  assembly: IHumanSkinNode, sketches: Readonly<Record<string, IHumanSkinSketch>>,
): IHumanSurface {
  const used: Set<string> = new Set();
  const find = (name: string): IHumanSkinSketch => {
    const sketch: IHumanSkinSketch | undefined = sketches[name];
    if (!sketch) throw new RangeError(`Missing part: ${name}`);
    return sketch;
  };
  const widthOf = (radius: IHumanSkinNode.IBlend["radius"]): number => {
    if (typeof radius === "number") return radius;
    return Math.min(...radius.of.map((name) => {
      const { half, detail } = find(name);
      if (half === undefined)
        throw new RangeError(`A join is measured by a part without a breadth: ${name}`);
      // A transition narrower than one cell breaks into teeth.
      return Math.max(detail, radius.share * half);
    }));
  };
  const compose = (
    node: IHumanSkinNode,
    mirrored: boolean,
  ): AutoMovieGeometryLoftAssembly.INode => {
    if (typeof node === "string") {
      used.add(node);
      return {
        type: "part",
        name: mirrored ? `${node}.right` : node,
        sketch: find(node),
        mirrored,
      };
    }
    const radius: number = widthOf(node.radius);
    if (node.type === "pair") return {
      type: "union", radius, children: [compose(node.child, false), compose(node.child, true)],
    };
    return {
      ...node,
      radius,
      children: node.children.map((child) => compose(child, mirrored)),
    };
  };
  // The left side stands for both.
  const { turned, ...mesh }: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh(
    compose(assembly, false),
    true,
  );
  const notes: IAutoMovieConstructionDiagnostic[] = Object.keys(sketches).filter((
    name,
  ) => !used.has(name)).map(
    (node) => ({
      node,
      contract: "every part in the skin",
      detail: "The part was sketched, and the assembly of the skin does not name it.",
    }),
  );
  if (turned.at)
    notes.push({
      node: "skin",
      contract: "every face of the skin looks outwards",
      detail: `${turned.count} faces of the skin lie turned over, one of them ${turned.at.map((v) => v.toFixed(1)).join(", ")} mm left, up and forward.`,
    });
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
  return keepOuterSkin({
    ...mesh,
    notes,
    positions: turn(mesh.positions, 0.001),
    normals: turn(mesh.normals, 1),
  });
}
