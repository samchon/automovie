import { AutoMovieEngineLoftPoint } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieArcLengthJet,
  IAutoMovieHumanWeb,
  IAutoMovieHumanWebCrests,
  IAutoMovieHumanWebInput,
} from "@automovie/interface";

import { AutoMovieHumanLoftMesh } from "../lofting/AutoMovieHumanLoftMesh";
import { AutoMovieHumanWebCurve } from "./AutoMovieHumanWebCurve";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieEngineSolidVector } from "@automovie/engine";
/**
 * The first stage of a web's build: every web the parent's ring parts at. A
 * web is the saddle where two children part at a pair of pinches (the ring
 * vertices where their arcs meet); its crest stands half the pinches' chord
 * past their middle along the parent's own surface, so the margin is round
 * across the hand. The stage also reads the parent's surface at its end ring:
 * its outward direction and its station jet, which every later stage copies.
 */
export namespace AutoMovieHumanWebCrest {
  /** Find the webs of a parent's ring and read the parent's surface at its end ring.
   *
   * @param input What the web needs from the surface being built. */
  export function of(input: IAutoMovieHumanWebInput): IAutoMovieHumanWebCrests {
    const { mesh, parent, down } = input;
    function position(v: number): Vec3 {
      return AutoMovieHumanLoftMesh.position(mesh, v);
    }
    const sp: number = down
      ? parent.layers[0]!.y
      : parent.layers[parent.layers.length - 1]!.y;
    const onParent: (t: number) => Vec3 = AutoMovieEngineLoftPoint.sampler(
      parent,
      sp,
    );
    const inParent: (t: number) => Vec3 = AutoMovieEngineLoftPoint.sampler(
      parent,
      sp + (down ? AutoMovieHumanWebCurve.H : -AutoMovieHumanWebCurve.H),
    );
    function outward(t: number): Vec3 {
      return AutoMovieEngineVector3.normalizeTuple(
        AutoMovieEngineSolidVector.sub(onParent(t), inParent(t)),
      );
    }
    // The parent's station curve at a phase, leaving its ring outward: its
    // first and second derivatives by the one-sided three-point rule, the jet
    // a column copies so it leaves the parent G2 (`AutoMovieHumanSeam`, J1).
    const deepParent: (t: number) => Vec3 = AutoMovieEngineLoftPoint.sampler(
      parent,
      sp +
        (down ? 2 * AutoMovieHumanWebCurve.H : -2 * AutoMovieHumanWebCurve.H),
    );
    function parentJet(t: number): IAutoMovieArcLengthJet {
      return AutoMovieHumanWebCurve.leaving(
        onParent(t),
        inParent(t),
        deepParent(t),
        -1,
      );
    }

    // The webs: every pair of pinches two children part at.
    const webs: Map<string, IAutoMovieHumanWeb> = new Map();
    function key(a: number, b: number): string {
      return `${Math.min(a, b)}:${Math.max(a, b)}`;
    }
    for (const share of input.shares)
      share.arcs.forEach((arc: number[], k: number): void => {
        const next: number[] = share.arcs[(k + 1) % share.arcs.length]!;
        const a: number = arc[arc.length - 1]!;
        const b: number = next[0]!;
        if (webs.has(key(a, b))) return;
        const first: number = Math.min(a, b);
        const second: number = Math.max(a, b);
        const A: Vec3 = position(first);
        const B: Vec3 = position(second);
        const xi: Vec3 = AutoMovieEngineVector3.normalizeTuple(
          AutoMovieEngineSolidVector.sub(B, A),
        );
        const rho: number =
          AutoMovieEngineSolidVector.norm(
            AutoMovieEngineSolidVector.sub(B, A),
          ) / 2;
        const mean: Vec3 = AutoMovieEngineSolidVector.add(
          outward(input.phase.get(first)!),
          outward(input.phase.get(second)!),
        );
        const ea: Vec3 = AutoMovieEngineVector3.normalizeTuple(
          AutoMovieEngineSolidVector.sub(
            mean,
            AutoMovieEngineSolidVector.scale(
              xi,
              AutoMovieEngineSolidVector.dot(mean, xi),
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
          S: AutoMovieEngineSolidVector.add(
            AutoMovieEngineSolidVector.scale(
              AutoMovieEngineSolidVector.add(A, B),
              0.5,
            ),
            AutoMovieEngineSolidVector.scale(ea, rho),
          ),
          lips: new Map(),
          crest: -1,
          children: new Map(),
        });
      });
    function webOf(a: number, b: number): IAutoMovieHumanWeb {
      return webs.get(key(a, b))!;
    }

    return { webs, webOf, position, outward, parentJet };
  }
}

type Vec3 = AutoMovieVector3Tuple;
