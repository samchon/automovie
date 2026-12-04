import { AutoMovieEngineSeamStation } from "@automovie/engine";
import type { IAutoMovieHumanShoulderRing, IAutoMovieHumanTrunkChains, IAutoMovieHumanTrunkLandmarks, IAutoMovieHumanTrunkSolution, IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieHumanShoulderRing } from "../../../generation/AutoMovieHumanShoulderRing";
import { AutoMovieHumanTrunkNeckSeat } from "../../../generation/AutoMovieHumanTrunkNeckSeat";
import { AutoMovieHumanTrunkQuadrant } from "../../../generation/AutoMovieHumanTrunkQuadrant";
import { AutoMovieHumanTrunkRing } from "../../../generation/AutoMovieHumanTrunkRing";
import { AutoMovieHumanTrunkRows } from "../../../generation/AutoMovieHumanTrunkRows";

export function build(
  solution: IAutoMovieHumanTrunkSolution,
  sampling: IAutoMovieHumanTrunkChains.ISampling,
): IAutoMovieHumanTrunkChains.BuildResult {
  const l: IAutoMovieHumanTrunkLandmarks = solution.landmarks;
  const neck: IAutoMovieLoftChain | undefined =
    solution.neck ?? solution.rawNeck?.();
  if (neck === undefined)
    throw new Error(
      "The explicit legacy trunk loft has no actual neck supplier",
    );
  if (
    neck.basis !== "spline" ||
    neck.order !== AutoMovieHumanTrunkQuadrant.ORDER
  )
    throw new Error(
      "The old trunk boundary requires the same periodic spline basis and control order as its actual neck",
    );
  const top: IAutoMovieLoftChain.ILayer =
    AutoMovieHumanTrunkNeckSeat.layer(neck);
  function spacing(): number {
    return AutoMovieHumanTrunkRows.MAX_GAP;
  }

  // Rows of each chain between its ends, the landmarks kept; the vault is
  // both chains' end and one row.
  const lower: number[] = AutoMovieHumanTrunkRows.stations(
    l.crotch,
    l.axilla,
    [l.buttock, l.iliocristale, l.omphalion, l.waist, l.fold, l.bust],
    spacing,
  );
  const higher: number[] = AutoMovieHumanTrunkRows.stations(
    l.axilla,
    top.y,
    [l.glenohumeral[1], solution.line.from],
    spacing,
  );
  const rows: number[] = [...lower, ...higher.slice(1)];
  const vault: number = lower.length - 1;
  const shoulder: IAutoMovieHumanShoulderRing.IInput = {
    column: solution.column,
    line: solution.line,
    oval: solution.oval,
    axilla: l.axilla,
  };

  // The torso's rings to the vault, shared by both families.
  const torso: number[][] = lower.map((y: number): number[] =>
    AutoMovieHumanTrunkRing.controls(solution.column.at(y)),
  );

  // A family: its rings at the vault and above it, the neck's layer on top,
  // under the station rule with the neck's copied layer kept.
  function family(
    name: string,
    ring: (y: number) => number[],
  ): IAutoMovieLoftChain {
    const layers: IAutoMovieLoftChain.ILayer[] = rows.map(
      (y: number, k: number): IAutoMovieLoftChain.ILayer => {
        if (k === rows.length - 1) return top;
        const coefficients: number[] = k < vault ? torso[k]! : ring(y);

        // Old coefficients are already world X/Z. Their explicit identity
        // frame puts them in the same product-rule representation as the
        // kept neck's local coefficients and actual translated level frame.
        return {
          y,
          coefficients,
          slopes: new Array<number>(coefficients.length).fill(0),
          frame: { origin: [0, y, 0], u: [1, 0, 0], v: [0, 0, 1] },
        };
      },
    );

    return AutoMovieEngineSeamStation.continuous(
      {
        name,
        basis: "spline",
        order: AutoMovieHumanTrunkQuadrant.ORDER,
        samples: sampling.samples,
        rule: sampling.rule,
        layers,
        reliefs: solution.reliefs,
      },
      [rows.length - 1],
    );
  }

  // The trunk's family reads the torso at the vault and the shoulders' wall
  // without the arm above it; the shoulders' family its own ring from the vault up.
  const trunk: IAutoMovieLoftChain = family("trunk", (y: number): number[] =>
    y <= l.axilla
      ? torso[vault]!
      : AutoMovieHumanShoulderRing.wall(shoulder, y),
  );
  const upper: IAutoMovieLoftChain = family(
    "upper",
    AutoMovieHumanShoulderRing.prepareControls(shoulder),
  );

  return [
    { ...trunk, layers: trunk.layers.slice(0, vault + 1) },
    { ...upper, layers: upper.layers.slice(vault) },
  ];
}
