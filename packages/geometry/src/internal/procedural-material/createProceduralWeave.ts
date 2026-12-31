import type { IAutoMovieProceduralPattern } from "@automovie/interface";

import type { AutoMovieGeometryProceduralPattern } from "../../material/AutoMovieGeometryProceduralPattern";
import { patternConstant } from "./patternConstant";
import { patternCoordinate } from "./patternCoordinate";
import { patternFraction } from "./patternFraction";
import { patternProduct } from "./patternProduct";
import { proceduralAcross } from "./proceduralAcross";
import { unit } from "./unit";

export function createProceduralWeave(
  props: AutoMovieGeometryProceduralPattern.IWeaveProps,
): IAutoMovieProceduralPattern {
  const { axis }: AutoMovieGeometryProceduralPattern.IWeaveProps = props;
  const direction: [number, number, number] = unit([axis.x, axis.y, axis.z]);
  const along: IAutoMovieProceduralPattern = patternCoordinate(direction);
  const across: IAutoMovieProceduralPattern = patternCoordinate(
    proceduralAcross(direction),
  );
  const warp: IAutoMovieProceduralPattern = { type: "floor", of: across };
  const weft: IAutoMovieProceduralPattern = { type: "floor", of: along };

  function profile(
    position: IAutoMovieProceduralPattern,
    index: IAutoMovieProceduralPattern,
  ): IAutoMovieProceduralPattern {
    return {
      type: "sine",
      of: patternProduct(patternConstant(Math.PI), patternFraction(position, index)),
    };
  }

  // Subtract the even part before adding one to preserve large indices.
  function parity(index: IAutoMovieProceduralPattern): IAutoMovieProceduralPattern {
    const remainder: IAutoMovieProceduralPattern = {
      type: "sum",
      of: [
        index,
        patternProduct(patternConstant(-2), {
          type: "floor",
          of: patternProduct(patternConstant(0.5), index),
        }),
      ],
    };
    return {
      type: "sum",
      of: [patternConstant(1), patternProduct(patternConstant(-2), remainder)],
    };
  }

  // The run sine is the other profile times the sign of its thread.
  const crossing: IAutoMovieProceduralPattern = patternProduct(
    parity(warp),
    parity(weft),
  );
  const u: IAutoMovieProceduralPattern = profile(across, warp);
  const v: IAutoMovieProceduralPattern = profile(along, weft);
  function threads(
    index: IAutoMovieProceduralPattern,
    height: IAutoMovieProceduralPattern,
    run: IAutoMovieProceduralPattern,
    side: number,
    layer: number,
  ): IAutoMovieProceduralPattern {
    const factors: IAutoMovieProceduralPattern[] = [
      height,
      height,
      {
        type: "sum",
        of: [
          patternConstant(0.5),
          patternProduct(patternConstant(0.5 * side), run, crossing),
        ],
      },
    ];
    if (props.jitter !== 0)
      factors.push({
        type: "sum",
        of: [
          patternConstant(1 - props.jitter),
          patternProduct(patternConstant(props.jitter), {
            type: "random",
            at: { x: index, y: patternConstant(0), z: patternConstant(0) },
            layer,
          }),
        ],
      });
    return patternProduct(...factors);
  }

  return {
    type: "maximum",
    of: [
      threads(warp, u, v, 1, props.layer),
      threads(weft, v, u, -1, (props.layer + 1) >>> 0),
    ],
  };
}
