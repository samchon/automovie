import { AutoMovieGeometryIllinois } from "@automovie/geometry";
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
 */
export function humanFootConnectionChord(
  owner: IAutoMovieHumanFootSource.ISource,
  station: number,
  across: number,
  slope: number = 0,
  section?: IAutoMovieHumanFootSource.IStation,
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
    section ?? humanFootSourceAt(owner, station);
  const frameJet: IAutoMovieHumanFootConnection.FrameJet | null =
    (owner.axis ?? owner.part.axis).jet?.(station) ?? null;
  const branches: IChordBranch[] = [];
  for (const start of [-Math.PI / 2, Math.PI / 2]) {
    function residual(phi: number): number {
      return source.phase(phi).p[1] - across;
    }
    const phi: number | null = AutoMovieGeometryIllinois.root(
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
        if (
          !jet.every((value: number): boolean => Math.abs(value) !== Infinity)
        )
          jet = null;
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
