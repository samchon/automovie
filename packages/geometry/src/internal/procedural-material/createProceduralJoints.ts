import type { IAutoMovieProceduralPattern } from "@automovie/interface";

import type { AutoMovieGeometryProceduralPattern } from "../../material/AutoMovieGeometryProceduralPattern";
import { centredNoise } from "./centredNoise";
import { patternConstant } from "./patternConstant";
import { patternNoise } from "./patternNoise";
import { patternProduct } from "./patternProduct";
import { patternSpace } from "./patternSpace";

export function createProceduralJoints(
  props: AutoMovieGeometryProceduralPattern.IJointsProps,
): IAutoMovieProceduralPattern {
  const { layer, share }: AutoMovieGeometryProceduralPattern.IJointsProps = props;
  const at: IAutoMovieProceduralPattern.IPlace = patternSpace();
  function noise(): IAutoMovieProceduralPattern {
    return centredNoise(patternNoise(props, at, (layer + 1) >>> 0));
  }
  if (share === 1) return noise();
  function distance(nearest: 1 | 2): IAutoMovieProceduralPattern {
    return { type: "cells", at, layer, nearest };
  }
  const gap: IAutoMovieProceduralPattern = {
    type: "sum",
    of: [distance(2), patternProduct(patternConstant(-1), distance(1))],
  };
  const cells: IAutoMovieProceduralPattern = {
    type: "minimum",
    of: [patternConstant(1), { type: "maximum", of: [patternConstant(0), gap] }],
  };
  if (share === 0) return cells;
  return {
    type: "sum",
    of: [
      patternProduct(patternConstant(1 - share), cells),
      patternProduct(patternConstant(share), noise()),
    ],
  };
}
