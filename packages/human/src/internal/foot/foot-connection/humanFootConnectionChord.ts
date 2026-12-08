import { AutoMovieEngineIllinois } from "@automovie/engine";
import type {
  AutoMovieScalarJet2,
  IAutoMovieHumanFootConnection,
  IAutoMovieHumanFootSource,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { humanFootSourceAt } from "../foot-source/humanFootSourceAt";

/**
 * Cut a fixed vertical parent chart at the real across location; implicit
 * differentiation retains its full native shape.
 *
 * @evidence contracts/common.md#principled-implementation Solves both monotone polar half branches and differentiates v(s,phi(s))=across+slope*s twice with the native total2 chain rule.
 * @evidence contracts/common.md#clear-and-simple-design One record exposes both world heights, midpoint, depth and separately available jets.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Requires residual at most1e-9 mm and available nondegenerate phase/frame derivatives; no clamp or ellipse approximation repairs failure.
 * @evidence contracts/common.md#meaningful-documentation States the fixed vertical chart premise, across path slope and absent physical2 behavior.
 * @evidence contracts/performance.md#efficient-algorithms Two roots have at most100 iterations each; each native phase evaluation is fixed-size.
 * @evidence contracts/performance.md#reuse-equivalent-work One station preparation supplies both roots and their analytic derivatives.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The returned chord retains only its generating owner and fixed-size contact data; regional demand does not retain a newly completed proximal parent.
 */
export function humanFootConnectionChord(
  owner: IAutoMovieHumanFootSource.ISource,
  station: number,
  across: number,
  slope: number = 0,
): IAutoMovieHumanFootConnection.IChord {
  const frame: IAutoMovieLoftSectionFrame = (
    owner.axis ?? owner.part.axis
  ).at(station);
  if (
    frame.u[0] !== 0 ||
    frame.u[1] !== 1 ||
    frame.u[2] !== 0 ||
    frame.v[1] !== 0
  )
    throw new Error("Toe contact needs its actual fixed vertical foot chart");
  const source: IAutoMovieHumanFootSource.IStation =
    humanFootSourceAt(owner, station);
  const frameJet: IAutoMovieHumanFootConnection.FrameJet | null =
    (owner.axis ?? owner.part.axis).jet?.(station) ?? null;
  const branches: IChordBranch[] = [];
  for (const start of [-Math.PI / 2, Math.PI / 2]) {
    function residual(phi: number): number {
      return source.phase(phi).p[1] - across;
    }
    const phi: number | null = AutoMovieEngineIllinois.root(
      residual,
      start,
      start + Math.PI,
      1e-9,
      100,
    );
    if (
      phi === null ||
      Math.abs(phi) === Infinity ||
      Math.abs(residual(phi)) > 1e-9
    )
      throw new Error(
        `${owner.name ?? owner.part.name}: no residual-checked local chord at ${station}/${across}`,
      );
    const y: number = frame.origin[1] + source.phase(phi).p[0];
    let jet: AutoMovieScalarJet2 | null = null;
    if (source.jet !== null && frameJet !== null) {
      const local: ReturnType<
        NonNullable<IAutoMovieHumanFootSource.IStation["jet"]>
      > = source.jet(phi);
      if (local.t[1] !== 0) {
        const first: number = (slope - local.s[1]) / local.t[1];
        const second: number =
          (-local.ss[1] -
            2 * local.st[1] * first -
            local.tt[1] * first * first) /
          local.t[1];
        jet = [
          y,
          frameJet.first.origin[1] + local.s[0] + local.t[0] * first,
          frameJet.second.origin[1] +
            local.ss[0] +
            2 * local.st[0] * first +
            local.tt[0] * first * first +
            local.t[0] * second,
        ];
        if (!jet.every((value: number): boolean => Math.abs(value) !== Infinity)) jet = null;
      }
    }
    branches.push({ y, jet });
  }
  branches.sort((a: { y: number }, b: { y: number }): number => a.y - b.y);
  const lower: IChordLower = branches[0]!;
  const upper: IChordUpper = branches[1]!;
  return {
    owner,
    station,
    across,
    frame,
    bottom: lower.y,
    top: upper.y,
    centre: (lower.y + upper.y) / 2,
    depth: upper.y - lower.y,
    lower: lower.jet,
    upper: upper.jet,
    unavailable:
      lower.jet !== null && upper.jet !== null
        ? null
        : (source.unavailable ??
          "local chord or frame physical2 unavailable"),
  };
}

interface IChordBranch {
  y: number;
  jet: AutoMovieScalarJet2 | null;
}

interface IChordLower {
  y: number;
  jet: AutoMovieScalarJet2 | null;
}

interface IChordUpper {
  y: number;
  jet: AutoMovieScalarJet2 | null;
}
