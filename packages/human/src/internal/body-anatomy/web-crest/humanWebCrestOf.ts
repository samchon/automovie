import { AutoMovieGeometrySolidVector, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanWeb,
  IAutoMovieHumanWebCrests,
  IAutoMovieHumanWebInput,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanLoftMeshPosition } from "../../loft-sampling/loft-mesh/humanLoftMeshPosition";
import { prepareHumanWebSection } from "../../shape-curves/web-curve/prepareHumanWebSection";

/** Find the webs of a parent's ring and read the parent's surface at its end ring.
 *
 * @param input What the web needs from the surface being built. */
export function humanWebCrestOf(
  input: IAutoMovieHumanWebInput,
): IAutoMovieResult<IAutoMovieHumanWebCrests, IAutoMovieGeometryError, null> {
  const { mesh, parent, down }: IAutoMovieHumanWebInput = input;
  function position(v: number): AutoMovieVector3Tuple {
    return humanLoftMeshPosition(mesh, v);
  }
  const sp: number = down
    ? parent.layers[0]!.y
    : parent.layers[parent.layers.length - 1]!.y;
  const prepared: ReturnType<typeof prepareHumanWebSection> =
    prepareHumanWebSection(parent, sp, down, -1);
  if (!prepared.success) return prepared;
  const { tangent, sample }: typeof prepared.value = prepared.value;
  const warnings: IAutoMovieGeometryError[] = [...(prepared.warnings ?? [])];
  function outward(t: number): ReturnType<IAutoMovieHumanWebCrests["outward"]> {
    const read: ReturnType<typeof tangent> = tangent(t);
    return read.success ? { ...read, value: read.value.direction } : read;
  }
  function parentJet(
    t: number,
  ): ReturnType<IAutoMovieHumanWebCrests["parentJet"]> {
    const read: ReturnType<typeof sample> = sample(t);
    return read.success ? { ...read, value: read.value.jet } : read;
  }

  // The webs: every pair of pinches two children part at.
  const webs: Map<string, IAutoMovieHumanWeb> = new Map();
  function key(a: number, b: number): string {
    return `${Math.min(a, b)}:${Math.max(a, b)}`;
  }
  for (const share of input.shares)
    for (const [k, arc] of share.arcs.entries()) {
      const next: number[] = share.arcs[(k + 1) % share.arcs.length]!;
      const a: number = arc[arc.length - 1]!;
      const b: number = next[0]!;
      if (webs.has(key(a, b))) continue;
      const first: number = Math.min(a, b);
      const second: number = Math.max(a, b);
      const A: AutoMovieVector3Tuple = position(first);
      const B: AutoMovieVector3Tuple = position(second);
      const xi: AutoMovieVector3Tuple = AutoMovieGeometryVector3.normalizeTuple(
        AutoMovieGeometrySolidVector.sub(B, A),
      );
      const rho: number =
        AutoMovieGeometrySolidVector.norm(
          AutoMovieGeometrySolidVector.sub(B, A),
        ) / 2;
      const left: ReturnType<typeof outward> = outward(input.phase.get(first)!);
      if (left.warnings !== undefined) warnings.push(...left.warnings);
      if (!left.success) return { ...left, warnings };
      const right: ReturnType<typeof outward> = outward(
        input.phase.get(second)!,
      );
      if (right.warnings !== undefined) warnings.push(...right.warnings);
      if (!right.success) return { ...right, warnings };
      const mean: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
        left.value,
        right.value,
      );
      const ea: AutoMovieVector3Tuple = AutoMovieGeometryVector3.normalizeTuple(
        AutoMovieGeometrySolidVector.sub(
          mean,
          AutoMovieGeometrySolidVector.scale(
            xi,
            AutoMovieGeometrySolidVector.dot(mean, xi),
          ),
        ),
      );
      webs.set(key(a, b), {
        first,
        second,
        A,
        B,
        xi,
        ea,
        rho,
        S: AutoMovieGeometrySolidVector.add(
          AutoMovieGeometrySolidVector.scale(
            AutoMovieGeometrySolidVector.add(A, B),
            0.5,
          ),
          AutoMovieGeometrySolidVector.scale(ea, rho),
        ),
        lips: new Map(),
        crest: -1,
        children: new Map(),
      });
    }
  function webOf(a: number, b: number): IAutoMovieHumanWeb {
    return webs.get(key(a, b))!;
  }

  return {
    success: true,
    value: { webs, webOf, position, outward, parentJet, sample },
    warnings,
  };
}
