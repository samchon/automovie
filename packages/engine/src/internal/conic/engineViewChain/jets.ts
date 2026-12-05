import type { IAutoMovieConicFieldJet, IAutoMovieResult, IAutoMovieViewChain } from "@automovie/interface";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";
import type { AutoMovieEngineViewChain } from "../../../geometry/AutoMovieEngineViewChain";

import { of } from "./of";
import { primal } from "./primal";
import { read } from "./read";

/**
 * Prepare the native jets of a chain at one station.
 *
 * Each phase reads its ray and the radius Hessian over station and phase. The
 * reader returns `null` where `read` has none or the phase speed vanishes.
 * Returns the chain's fault instead of a reader.
 */
export function jets(
  input: IAutoMovieViewChain.IFieldInput,
): IAutoMovieResult<Reader> {
  const section: IAutoMovieViewChain.ISection = of(primal(input));
  if (section.fault !== null)
    return { success: false, reason: section.fault };
  const K: number = input.points.length;

  // Station-only jets of every arc: its ends, its control point and its weight.
  function crossJ(
    a: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet],
    b: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet],
  ): IAutoMovieConicFieldJet.IJet {
    return AutoMovieEngineConicFieldJet.AD.subtract(
      AutoMovieEngineConicFieldJet.AD.multiply(a[0], b[1]),
      AutoMovieEngineConicFieldJet.AD.multiply(a[1], b[0]),
    );
  }
  const pieces: IJetsPiece[] = section.arcs.map(
    (
      _: IAutoMovieViewChain.IArc,
      j: number,
    ): {
      P0: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet];
      A: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet];
      P2: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet];
      w: IAutoMovieConicFieldJet.IJet;
    } => {
      const k: number = (j + 1) % K;
      const [P0, T0, P2, T2] = [
        input.points[j]!,
        input.tangents[j]!,
        input.points[k]!,
        input.tangents[k]!,
      ];
      const d: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] =
        [AutoMovieEngineConicFieldJet.AD.subtract(P2[0], P0[0]), AutoMovieEngineConicFieldJet.AD.subtract(P2[1], P0[1])];
      const a: IAutoMovieConicFieldJet.IJet = AutoMovieEngineConicFieldJet.AD.divide(
        crossJ(d, T2),
        crossJ(T0, T2),
      );
      const A: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] =
        [
          AutoMovieEngineConicFieldJet.AD.add(P0[0], AutoMovieEngineConicFieldJet.AD.multiply(a, T0[0])),
          AutoMovieEngineConicFieldJet.AD.add(P0[1], AutoMovieEngineConicFieldJet.AD.multiply(a, T0[1])),
        ];
      const w: IAutoMovieConicFieldJet.IJet = AutoMovieEngineConicFieldJet.AD.divide(
        input.shoulders[j]!,
        AutoMovieEngineConicFieldJet.AD.subtract(AutoMovieEngineConicFieldJet.AD.constant(1), input.shoulders[j]!),
      );
      return { P0, A, P2, w };
    },
  );
  const value: Reader = (
    phi: number,
  ): IAutoMovieViewChain.IReading | null => {
    const at: IAutoMovieViewChain.IRead | null = read(section, phi);
    if (at === null) return null;
    const { P0, A, P2, w } = pieces[at.index]!;

    // B(s, t) with t the second coordinate.
    const t: IAutoMovieConicFieldJet.IJet = [at.t, 0, 1, 0, 0, 0];
    const u: IAutoMovieConicFieldJet.IJet = AutoMovieEngineConicFieldJet.AD.subtract(
      AutoMovieEngineConicFieldJet.AD.constant(1),
      t,
    );
    const b0: IAutoMovieConicFieldJet.IJet = AutoMovieEngineConicFieldJet.AD.multiply(
      u,
      u,
    );
    const b1: IAutoMovieConicFieldJet.IJet = AutoMovieEngineConicFieldJet.AD.multiply(
      AutoMovieEngineConicFieldJet.AD.constant(2),
      AutoMovieEngineConicFieldJet.AD.multiply(
        w,
        AutoMovieEngineConicFieldJet.AD.multiply(u, t),
      ),
    );
    const b2: IAutoMovieConicFieldJet.IJet = AutoMovieEngineConicFieldJet.AD.multiply(
      t,
      t,
    );
    const den: IAutoMovieConicFieldJet.IJet = AutoMovieEngineConicFieldJet.AD.add(
      AutoMovieEngineConicFieldJet.AD.add(b0, b1),
      b2,
    );
    const B: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] = [
      0, 1,
    ].map(
      (c: number): IAutoMovieConicFieldJet.IJet =>
        AutoMovieEngineConicFieldJet.AD.divide(
          AutoMovieEngineConicFieldJet.AD.add(
            AutoMovieEngineConicFieldJet.AD.add(AutoMovieEngineConicFieldJet.AD.multiply(b0, P0[c]!), AutoMovieEngineConicFieldJet.AD.multiply(b1, A[c]!)),
            AutoMovieEngineConicFieldJet.AD.multiply(b2, P2[c]!),
          ),
          den,
        ),
    ) as [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet];

    // R = |B| and Phi = atan2(B), as (s, t) jets.
    const R: IAutoMovieConicFieldJet.IJet = AutoMovieEngineConicFieldJet.AD.sqrt(
      AutoMovieEngineConicFieldJet.AD.add(
        AutoMovieEngineConicFieldJet.AD.multiply(B[0], B[0]),
        AutoMovieEngineConicFieldJet.AD.multiply(B[1], B[1]),
      ),
    );
    const Phi: IAutoMovieConicFieldJet.IJet = phase(B);

    // Invert t(s, phi) and compose R(s, t(s, phi)).
    const pt: number = Phi[2];
    if (pt <= 0) return null;
    const tp: number = 1 / pt;
    const ts: number = -Phi[1] / pt;
    const tpp: number = -Phi[5] * tp * tp * tp;
    const tsp: number = -(Phi[4] + Phi[5] * ts) * tp * tp;
    const tss: number = -(Phi[3] + 2 * Phi[4] * ts + Phi[5] * ts * ts) / pt;
    return {
      point: at.point,
      radial: [
        R[0],
        R[1] + R[2] * ts,
        R[2] * tp,
        R[3] + 2 * R[4] * ts + R[5] * ts * ts + R[2] * tss,
        (R[4] + R[5] * ts) * tp + R[2] * tsp,
        R[5] * tp * tp + R[2] * tpp,
      ],
      sided: at.sided,
    };
  };
  return { success: true, value };
}

type Reader = AutoMovieEngineViewChain.Reader;

/**
 * Read a point jet's atan2 as a jet.
 *
 * First partials are `B x B_i / |B|^2`; second partials by the quotient rule.
 */
function phase(
  B: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet],
): IAutoMovieConicFieldJet.IJet {
  const [x, y] = B;
  const q: number = x[0] * x[0] + y[0] * y[0];
  function first(i: number): number {
    return (x[0] * y[i]! - y[0] * x[i]!) / q;
  }
  function qd(i: number): number {
    return 2 * (x[0] * x[i]! + y[0] * y[i]!);
  }

  // d/dj (x y_i - y x_i) = x_j y_i + x y_ij - y_j x_i - y x_ij.
  function second(i: number, j: number, ij: number): number {
    return (
      (x[j]! * y[i]! + x[0] * y[ij]! - y[j]! * x[i]! - y[0] * x[ij]!) / q -
      ((x[0] * y[i]! - y[0] * x[i]!) * qd(j)) / (q * q)
    );
  }
  return [
    Math.atan2(y[0], x[0]),
    first(1),
    first(2),
    second(1, 1, 3),
    second(1, 2, 4),
    second(2, 2, 5),
  ];
}

interface IJetsPiece {
  P0: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet];
  A: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet];
  P2: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet];
  w: IAutoMovieConicFieldJet.IJet;
}
