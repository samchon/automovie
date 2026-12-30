import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { scaled } from "../authored-measures/scaled";

type Measure<D extends string> = IAutoMovieModelDeclaration.IExpression<D>;

/** The knob rises above the face. Its widest station gives the hand clearance. */
export function tamperProfile<D extends string>(
  build: AutoMovieArchetypeBarHospitality.ITamperBuild,
  diameter: Measure<D>,
  height: Measure<D>,
): {
  face: Measure<D>;
  knob: Measure<D>;
  radius: Measure<D>;
  grip: Measure<D>;
  stations: readonly { y: Measure<D>; outer: Measure<D> }[];
} {
  const radius = scaled<D>(0.5, diameter);
  const face = scaled<D>(build.tamperFace, height);
  const knob = difference<D>(height, face);
  const stations = build.tamperKnob.map(([y, share]) => ({
    y: scaled<D>(y, knob),
    outer: scaled<D>(share, radius),
  }));
  return {
    face,
    knob,
    radius,
    stations,
    grip: stations.reduce<Measure<D>>((width, { outer }) => larger<D>(width, outer), 0),
  };
}
