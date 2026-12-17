import type {
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionWidth,
} from "@automovie/interface";

import type { AutoMovieHumanRootMerge } from "../../../generation/anatomy/AutoMovieHumanRootMerge";

/** Join the child and parent along their crossing. */
export function humanRootMergeJoin(
  props: AutoMovieHumanRootMerge.IMerge,
): IAutoMovieConstructionJoin {
  /** Columns and rows of a blend. */
  const COLUMNS: number = 144;
  const ROWS: number = 8;

  /** Station lines the seed's search walks, and the share of the child it ends at. */
  const SEARCH_PHASES: number = 16;
  const SEARCH_TO: number = 0.7;

  /** Largest gap accepted between the two surfaces at a traced point, metres. */
  const TOLERANCE_M: number = 1e-6;

  /** Least angle between the two surfaces along the crossing, radians. */
  const GRAZING_RAD: number = 0.02;

  function widthOf(values: readonly number[]): IAutoMovieConstructionWidth {
    const n: number = values.length;
    const chords: number[] = values.map(
      (_: number, k: number): number =>
        (props.scale * values[props.mirrored ? (n - k) % n : k]!) / 1000,
    );
    return props.share === undefined
      ? { type: "chords", values: chords, clock: "phase" }
      : {
          type: "curvature",
          share: props.share,
          cap: Math.max(...chords),
          caps: chords,
          clock: "phase",
          end: null,
        };
  }
  const width: IAutoMovieConstructionWidth = widthOf(props.chords);
  return {
    type: "join",
    kind: "merge",
    name: props.name,
    host: props.host,
    part: props.part,
    seed: props.seed ?? {
      type: "search",
      partFace: props.partFace,
      hostFace: props.hostFace,
      phase: 0,
      phases: SEARCH_PHASES,
      from: 0,
      to: SEARCH_TO,
    },
    // A child that lies along its parent crosses it in a curve that turns back in the child's phase, where no phase has one crossing: it
    // is marched by its own arclength, as a CAD kernel's walking intersection is (OpenCascade, `IntWalk_PWalking`).
    parameter: props.along
      ? { type: "arc", rail: "station" }
      : { type: "phase" },
    partWidth: width,
    hostWidth:
      props.hostChords === undefined ? width : widthOf(props.hostChords),
    continuity: "G2",
    count: props.columns ?? COLUMNS,
    rows: props.rows ?? ROWS,
    tolerance: TOLERANCE_M,
    grazing: GRAZING_RAD,
    clamp: true,
  };
}
