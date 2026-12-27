import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeShear } from "../../models/props/tool/AutoMovieArchetypeShear";
import { scaled } from "../authored-measures/scaled";
import { asPartUse } from "./asPartUse";
import { declareRingHandlePart } from "./declareRingHandlePart";
import { declareShearBladePart } from "./declareShearBladePart";

/**
 * Declare a reusable two-blade shear assembly with handed pivot, fixed lower blade and open rings.
 */
export function declareShearPart(
  params: AutoMovieArchetypeShear.IParams,
): IAutoMoviePartAssembly {
  const lowerBlade =
    params.lowerBlade ??
    declareShearBladePart({
      bladeLength: params.bladeLength,
      bladeWidth: params.bladeWidth,
      thickness: params.thickness,
      shankLength: params.shankLength,
      kg: params.bladeKg,
      pivotSide: "top",
      material: params.bladeMaterial,
    });
  const upperBlade =
    params.upperBlade ??
    declareShearBladePart({
      bladeLength: params.bladeLength,
      bladeWidth: params.bladeWidth,
      thickness: params.thickness,
      shankLength: params.shankLength,
      kg: params.bladeKg,
      pivotSide: "bottom",
      material: params.bladeMaterial,
    });
  const defaultHandle = (): IAutoMoviePart =>
    declareRingHandlePart({
      ringBore: params.ringBore,
      rimWidth: params.rimWidth,
      rimHeight: params.rimHeight,
      kg: params.handleKg,
      material: params.handleMaterial,
    });
  const fingerHandle = params.fingerHandle ?? defaultHandle();
  const thumbHandle = params.thumbHandle ?? defaultHandle();

  const range: readonly [
    IAutoMovieModelDeclaration.IExpression<string>,
    IAutoMovieModelDeclaration.IExpression<string>,
  ] =
    params.handedness === "left"
      ? [scaled(-1, params.opening), 0]
      : [0, params.opening];

  return AutoMovieArchetypePart.assemble({
    base: "lowerBlade",
    uses: {
      lowerBlade: asPartUse(lowerBlade),
      upperBlade: asPartUse(upperBlade),
      fingerHandle: asPartUse(fingerHandle),
      thumbHandle: asPartUse(thumbHandle),
    },
    joins: {
      pivot: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("lowerBlade", "pivot"),
        AutoMovieArchetypePart.ref("upperBlade", "pivot"),
        range,
      ),
      fingerMount: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("lowerBlade", "handleMount"),
        AutoMovieArchetypePart.ref("fingerHandle", "mount"),
      ),
      thumbMount: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("upperBlade", "handleMount"),
        AutoMovieArchetypePart.ref("thumbHandle", "mount"),
      ),
    },
    ports: {
      fingerMount: AutoMovieArchetypePart.ref("lowerBlade", "handleMount"),
      thumbMount: AutoMovieArchetypePart.ref("upperBlade", "handleMount"),
    },
    controls: {
      pivot: { joint: "pivot" },
    },
    sites: {
      fingerRing: AutoMovieArchetypePart.ref("fingerHandle", "grip"),
      thumbRing: AutoMovieArchetypePart.ref("thumbHandle", "grip"),
      cutEdge: AutoMovieArchetypePart.ref("lowerBlade", "cutEdge"),
      tip: AutoMovieArchetypePart.ref("lowerBlade", "tip"),
    },
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
