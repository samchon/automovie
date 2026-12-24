import type {
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanHairHem,
  IAutoMovieHumanHairLock,
  IAutoMovieHumanHairTie,
  IAutoMovieHumanScalpPoint,
} from "@automovie/interface";

/**
 * Write out a style from its rows, with the settings of ordinary open hair for
 * whatever a row leaves out.
 */
export function designHumanHair(rows: IRows): IAutoMovieHumanHairDesign {
  const at = (
    [bearing, elevation]: readonly [number, number],
  ): IAutoMovieHumanScalpPoint => ({
    bearing,
    elevation,
  });
  return {
    parts: Object.entries(rows.parts ?? {}).map(([name, points]) => ({
      name,
      points: points.map(at),
    })),
    locks: rows.locks.map(
      ([name, root, path, own]): IAutoMovieHumanHairLock => ({
        name,
        side: "both",
        root: at(root),
        path: path.map(([bearing, elevation, off]) => ({
          bearing,
          elevation,
          off,
        })),
        length: 1,
        rise: 30,
        hold: 0,
        turn: 0,
        width: 14,
        gather: 0.45,
        stagger: 0.1,
        weight: 1,
        tie: null,
        rope: null,
        row: false,
        ...rows.common,
        ...own,
      }),
    ),
    ties: (rows.ties ?? []).map(
      (tie): IAutoMovieHumanHairTie => ({ rope: null, bun: null, ...tie }),
    ),
    hem: rows.hem ?? null,
    loose: rows.loose ?? 0.03,
  };
}

interface IRows {
  /** Lines of the parts by their names, each point a bearing and an elevation. */
  readonly parts?: Readonly<Record<string, readonly (readonly [number, number])[]>>;
  readonly ties?: readonly (Omit<IAutoMovieHumanHairTie, "rope" | "bun"> & Partial<IAutoMovieHumanHairTie>)[];
  readonly hem?: IAutoMovieHumanHairHem;
  readonly loose?: number;

  /** What every lock of the style shares. */
  readonly common?: Settings;

  /** Name, root and path of each lock, and what is its own. */
  readonly locks: readonly (readonly [
    name: string,
    root: readonly [bearing: number, elevation: number],
    path: readonly (readonly [bearing: number, elevation: number, off: number])[],
    own?: Settings,
  ])[];
}

type Settings = Partial<Omit<IAutoMovieHumanHairLock, "name" | "root" | "path">>;
