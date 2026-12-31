import type { IAutoMovieProceduralPattern } from "@automovie/interface";

import type { AutoMovieGeometryMaterial } from "../../material/AutoMovieGeometryMaterial";
import type { AutoMovieGeometryProceduralPattern } from "../../material/AutoMovieGeometryProceduralPattern";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { patternConstant } from "./patternConstant";
import { patternCoordinate } from "./patternCoordinate";
import { patternFraction } from "./patternFraction";
import { patternNoise } from "./patternNoise";
import { patternProduct } from "./patternProduct";
import { patternSpace } from "./patternSpace";
import { proceduralFrame } from "./proceduralFrame";

export function createProceduralRings(
  props: AutoMovieGeometryProceduralPattern.IRingsProps,
): IAutoMovieProceduralPattern {
  const frame: AutoMovieGeometryMaterial.IProceduralFrame = proceduralFrame(
    props.axis,
  );
  const radial: IAutoMovieProceduralPattern = patternFraction({
    type: "length",
    of: [patternCoordinate(frame.across), patternCoordinate(frame.normal)],
  });
  function displacement(): IAutoMovieProceduralPattern {
    const frequency: number = 1 / props.wander;
    let at: IAutoMovieProceduralPattern.IPlace;
    // A subnormal wavelength may have no representable reciprocal. Split
    // the frequency into two representable factors in the declaration.
    if (frequency === Infinity) {
      const scale: IAutoMovieProceduralPattern = patternConstant(powerOfTwo(512));
      at = patternSpace(powerOfTwo(-512) / props.wander);
      at.x = patternProduct(at.x, scale);
      at.y = patternProduct(at.y, scale);
      at.z = patternProduct(at.z, scale);
    } else at = patternSpace(frequency);
    const shift: IAutoMovieProceduralPattern = patternProduct(
      patternConstant(props.amplitude),
      patternNoise(props, at),
    );
    return props.amplitude > 1 ? patternFraction(shift) : shift;
  }

  // Squaring sin(πr) gives the cosine profile without a phase shift.
  const phase: IAutoMovieProceduralPattern =
    props.amplitude === 0
      ? radial
      : { type: "sum", of: [radial, displacement()] };
  const wave: IAutoMovieProceduralPattern = {
    type: "sine",
    of: patternProduct(patternConstant(Math.PI), phase),
  };
  return patternProduct(wave, wave);
}
