import type { IAutoMovieProceduralPattern } from "@automovie/interface";

import type { AutoMovieGeometryMaterial } from "../../material/AutoMovieGeometryMaterial";
import type { AutoMovieGeometryProceduralPattern } from "../../material/AutoMovieGeometryProceduralPattern";
import { centredNoise } from "./centredNoise";
import { patternCoordinate } from "./patternCoordinate";
import { patternNoise } from "./patternNoise";
import { patternSpace } from "./patternSpace";
import { proceduralFrame } from "./proceduralFrame";

export function createProceduralFractal(
  props: AutoMovieGeometryProceduralPattern.IFractalProps,
): IAutoMovieProceduralPattern {
  if (props.stretch === undefined)
    return centredNoise(patternNoise(props, patternSpace()));
  const { axis, ratio }: AutoMovieGeometryProceduralPattern.IStretch =
    props.stretch;
  const frame: AutoMovieGeometryMaterial.IProceduralFrame = proceduralFrame(axis);
  return centredNoise(
    patternNoise(props, {
      x: patternCoordinate(frame.along),
      y: patternCoordinate(frame.across, ratio),
      z: patternCoordinate(frame.normal, ratio),
    }),
  );
}
