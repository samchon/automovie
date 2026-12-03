import { AutoMovieEngineLoftSectionNative } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBreastConnection,
  IAutoMovieHumanGlutealParent,
  IAutoMovieHumanMassSource,
  IAutoMovieResult,
  IAutoMovieResultFailure,
} from "@automovie/interface";

import { AutoMovieHumanGlutealParent } from "./AutoMovieHumanGlutealParent";

/**
 * Derive a breast's internal AP root from actual whole-parent local chords,
 * preserving its separate footprint and public apex.
 */
export namespace AutoMovieHumanBreastConnection {
  /**
   * Find a common interior root plane using the parent source at every tested
   * footprint phase, with bounded refinement.
   */
  export function create(
    input: IAutoMovieHumanBreastConnection.IInput,
  ): IAutoMovieResult<IAutoMovieHumanBreastConnection.IConnection> {
    if (!input.footprint.every((edge: number): boolean => edge > 0))
      return fail("Breast contact needs a positive own footprint");
    const parentResult: IAutoMovieResult<IAutoMovieHumanGlutealParent.IParent> =
      AutoMovieHumanGlutealParent.trunkOnly(input.trunk);
    if (!parentResult.success) return parentResult;
    const parent: IAutoMovieHumanGlutealParent.IParent = parentResult.value;
    const centreResult: IAutoMovieResult<IAutoMovieHumanGlutealParent.IChord[]> =
      parent.chord(input.target[1], input.target[2]);
    if (!centreResult.success) return centreResult;
    const centre: IAutoMovieHumanGlutealParent.IChord[] = centreResult.value;
    if (centre.length !== 1)
      return fail("Breast apex has no unique actual parent AP chord");
    const wall: AutoMovieVector3Tuple = [
      centre[0]!.front.x,
      input.target[1],
      input.target[2],
    ];
    const amplitude: number = input.target[0] - wall[0];
    if (amplitude <= 0)
      return fail("Breast public apex leaves no positive local AP projection");
    const extents: number[] = [
      input.footprint[0],
      input.footprint[input.lateral === 1 ? 3 : 1],
      input.footprint[2],
      input.footprint[input.lateral === 1 ? 1 : 3],
    ];
    const shape: ReturnType<typeof AutoMovieEngineLoftSectionNative.phase> =
      AutoMovieEngineLoftSectionNative.phase({
        extents,
        shoulders: [
          input.shoulder,
          input.shoulder,
          input.shoulder,
          input.shoulder,
        ],
      });
    function read(phi: number): IAutoMovieResult<IFootprintContact> {
      const local: [number, number] = shape(phi).p;
      const y: number = wall[1] + local[0];
      const z: number = wall[2] - local[1];
      const chords: IAutoMovieResult<IAutoMovieHumanGlutealParent.IChord[]> =
        parent.chord(y, z);
      if (!chords.success) return chords;
      return chords.value.length === 1
        ? { success: true, value: { y, z, chord: chords.value[0]! } }
        : fail("Breast footprint has no unique actual parent chord");
    }
    let previous: [number, number] | null = null;
    for (let count: number = 32; count <= 1024; count *= 2) {
      let lower: number = -Infinity;
      let upper: number = wall[0];
      for (let k: number = 0; k < count; k++) {
        const contact: IAutoMovieResult<IFootprintContact> = read(
          (2 * Math.PI * k) / count,
        );
        if (!contact.success) return contact;
        lower = Math.max(lower, contact.value.chord.back.x);
        upper = Math.min(upper, contact.value.chord.front.x);
      }
      if (Math.abs(lower) === Infinity || Math.abs(upper) === Infinity || upper <= lower)
        return fail(
          `Breast footprint has no common internal AP interval [${lower},${upper}]`,
        );
      if (
        previous !== null &&
        Math.max(
          Math.abs(lower - previous[0]),
          Math.abs(upper - previous[1]),
        ) <= 1e-3
      ) {
        const root: AutoMovieVector3Tuple = [
          (lower + upper) / 2,
          wall[1],
          wall[2],
        ];
        return {
          success: true,
          value: {
            parent,
            wall,
            normal: [1, 0, 0],
            amplitude,
            root,
            embed: wall[0] - root[0],
            rootInterval: [lower, upper],
            phases: count,
            contact(
              phi: number,
            ): IAutoMovieResult<IAutoMovieHumanMassSource.IContact> {
              const value: IAutoMovieResult<IFootprintContact> = read(phi);
              if (!value.success) return value;
              const { y, z, chord }: IFootprintContact = value.value;
              return root[0] >= chord.back.x && root[0] <= chord.front.x
                ? { success: true, value: { point: [root[0], y, z], chord } }
                : fail("Breast root leaves its actual parent at this phase");
            },
          },
        };
      }
      previous = [lower, upper];
    }
    return fail(
      "Breast root phase refinement did not reach its declared numerical accuracy",
    );
  }
}

/*
 * Own footprint coordinates with the actual parent contact interval.
 */
interface IFootprintContact {
  /*
   * World height, mm.
   */
  y: number;
  /*
   * World across coordinate, mm.
   */
  z: number;
  /*
   * Actual whole-parent interval.
   */
  chord: IAutoMovieHumanGlutealParent.IChord;
}

/*
 * A refused breast connection with its reason.
 */
function fail(reason: string): IAutoMovieResultFailure {
  return { success: false, reason };
}
