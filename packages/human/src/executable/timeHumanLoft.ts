import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

import { HUMAN_LOFT_PRESET } from "../internal/profile-loft/HUMAN_LOFT_PRESET";
import type { IHumanLoftPart } from "../internal/profile-loft/IHumanLoftPart";
import type { IHumanLoftPreset } from "../internal/profile-loft/IHumanLoftPreset";
import { buildHumanSurface } from "../internal/profile-loft/buildHumanSurface";
import { placeHumanLoftPart } from "../internal/profile-loft/placeHumanLoftPart";
import { simplifyHumanLoftPreset } from "../internal/profile-loft/simplifyHumanLoftPreset";

/**
 * Print the milliseconds from the sketches of the body to its mesh, for the
 * drawn preset and for each deviation given in cells.
 *
 * `loft` prepares the curved surface of every part once. `whole` places, lofts,
 * joins and meshes the body, so the difference is the join and the mesh. Every
 * step runs twice and the second time counts, after the code is warm.
 */
const { assembly, joints } = HUMAN_LOFT_PRESET;
// The mouth lining is drawn elsewhere from the size of the mouth.
const shape: IHumanLoftPreset.INode = drop(assembly, "mouth.sac");

report("drawn", HUMAN_LOFT_PRESET.parts);
for (const word of process.argv.slice(2)) {
  let parts: Record<string, IHumanLoftPart> = {};
  const reduce: number = time(() => { parts = simplifyHumanLoftPreset(HUMAN_LOFT_PRESET, Number(word)); }, 1);
  console.log(`reduce to ${word}: ${reduce.toFixed(0)} ms`);
  report(word, parts);
}

function report(name: string, parts: Readonly<Record<string, IHumanLoftPart>>): void {
  let sketches: AutoMovieGeometryLoftAssembly.ISketch[] = [];
  let vertices: number = 0;
  const place: number = time(() => { sketches = Object.values(parts).map((part) => placeHumanLoftPart(part, joints)); });
  const loft: number = time(() => { sketches.forEach((sketch) => AutoMovieGeometryLoftAssembly.prepareDistance(sketch)); });
  const whole: number = time(() => {
    vertices = buildHumanSurface({ parts, joints, assembly: shape }).positions.length / 3;
  });
  const points: number = Object.values(parts).reduce((sum, { profiles }) => sum + profiles.length * profiles[0]!.points.length, 0);
  console.log(`${name}: ${points} sketch points, ${vertices} vertices, `
    + `place ${place.toFixed(1)} ms, loft ${loft.toFixed(0)} ms, whole ${whole.toFixed(0)} ms`);
}

function time(work: () => void, runs: number = 2): number {
  let last: number = 0;
  for (let i = 0; i < runs; ++i) {
    const from: number = performance.now();
    work();
    last = performance.now() - from;
  }
  return last;
}

function drop(node: IHumanLoftPreset.INode, name: string): IHumanLoftPreset.INode {
  if (typeof node === "string") return node;
  if (node.type === "pair") return { ...node, child: drop(node.child, name) };
  return { ...node, children: node.children.filter((child) => child !== name).map((child) => drop(child, name)) };
}
