import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieHumanBackProfile,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { HUMAN_BACK_PROFILE_COLUMN } from "./HUMAN_BACK_PROFILE_COLUMN";
import { HUMAN_BACK_PROFILE_SHAPE } from "./HUMAN_BACK_PROFILE_SHAPE";

/**
 * A person's back line from cervicale's height, stature, sex and posture
 * inputs: the kyphosis and lordosis angles are the person's
 * `kyphoticAngle` and `lordoticAngle` (DIERS surface tangents between the
 * inflections; their defaults are the Bioengineering 2022 Table 4 means,
 * `AutoMovieHumanBodyAnatomy`); the thoracic bending angle and the trunk
 * length stay the survey's for the sex ({@link SHAPE}). Premise: the
 * kyphosis exceeds twice the thoracic bending (the inflection leans
 * forward), and the lordosis exceeds that remainder.
 *
 * @param measures A person's resolved measures.
 */
export function humanBackProfileOf(
  measures: IAutoMovieHumanBodyMeasures,
): IAutoMovieHumanBackProfile.IProfile {
  const shape: IAutoMovieHumanBackProfile.IShape =
    HUMAN_BACK_PROFILE_SHAPE[measures.sex === AutoMovieHumanSex.Female ? 0 : 1];
  const rad: number = Math.PI / 180;
  const kyphosis: number = measures.kyphoticAngle;
  const lordosis: number = measures.lordoticAngle;
  const alpha: number = 2 * shape.thoracicBending * rad;
  const beta: number = (kyphosis - 2 * shape.thoracicBending) * rad;
  const gamma: number =
    (lordosis - kyphosis + 2 * shape.thoracicBending) * rad;

  // Arc lengths R1 (alpha + beta) and R2 (beta + gamma) stand as the
  // thoracic and lumbar columns' lengths; with R1 = 1 the C7 to PSIS chord
  // is (dx, dy), and R1 scales it to the person's trunk length.
  const ratio: number =
    (HUMAN_BACK_PROFILE_COLUMN.lumbar /
      HUMAN_BACK_PROFILE_COLUMN.thoracic) *
      ((alpha +
      beta) /
      (beta +
      gamma));
  const dx: number =
    Math.cos(alpha) -
    Math.cos(beta) +
    ratio * (Math.cos(gamma) - Math.cos(beta));
  const dy: number =
    -(Math.sin(alpha) + Math.sin(beta)) -
    ratio * (Math.sin(beta) + Math.sin(gamma));
  const r1: number =
    (shape.trunkLength * (measures.stature / shape.stature)) /
    Math.hypot(dx, dy);
  const r2: number = ratio * r1;

  // Knots down the line; x relative to cervicale.
  const top: number = measures.cervicaleHeight;
  const apex: [number, number] = [
    r1 * (Math.cos(alpha) - 1),
    top - r1 * Math.sin(alpha),
  ];
  const turn: [number, number] = [
    r1 * (Math.cos(alpha) - Math.cos(beta)),
    apex[1] - r1 * Math.sin(beta),
  ];
  const lordotic: [number, number] = [
    turn[0] + r2 * (1 - Math.cos(beta)),
    turn[1] - r2 * Math.sin(beta),
  ];
  const psis: [number, number] = [
    lordotic[0] + r2 * (Math.cos(gamma) - 1),
    lordotic[1] - r2 * Math.sin(gamma),
  ];
  const knots: IAutoMovieHumanBackProfile.IKnot[] = [
    {
      name: "cervicale",
      y: top,
      x: 0,
      slope: Math.tan(alpha),
      curvature: 1 / (r1 * AutoMovieGeometryMath.pow(Math.cos(alpha), 3)),
    },
    {
      name: "kyphosisApex",
      y: apex[1],
      x: apex[0],
      slope: 0,
      curvature: 1 / r1,
    },
    {
      name: "inflection",
      y: turn[1],
      x: turn[0],
      slope: -Math.tan(beta),
      curvature: 0,
    },
    {
      name: "lordosisApex",
      y: lordotic[1],
      x: lordotic[0],
      slope: 0,
      curvature: -1 / r2,
    },
    {
      name: "psis",
      y: psis[1],
      x: psis[0],
      slope: Math.tan(gamma),
      curvature: -1 / (r2 * AutoMovieGeometryMath.pow(Math.cos(gamma), 3)),
    },
  ];

  // Each arc inverted for its tangent angle psi at a height: on the
  // thoracic arc sin psi = sin alpha + (y - top) / R1, on the lumbar one
  // sin psi = (turn - y) / R2 - sin beta; the lean is tan psi.
  function at(y: number): [number, number, number] {
    if (y >= top) return [Math.tan(alpha) * (y - top), Math.tan(alpha), 0];
    if (y >= turn[1]) {
      const psi: number = Math.asin(Math.sin(alpha) + (y - top) / r1);
      return [
        r1 * (Math.cos(alpha) - Math.cos(psi)),
        Math.tan(psi),
        1 / (r1 * AutoMovieGeometryMath.pow(Math.cos(psi), 3)),
      ];
    }
    if (y >= psis[1]) {
      const psi: number = Math.asin((turn[1] - y) / r2 - Math.sin(beta));
      return [
        turn[0] + r2 * (Math.cos(psi) - Math.cos(beta)),
        Math.tan(psi),
        -1 / (r2 * AutoMovieGeometryMath.pow(Math.cos(psi), 3)),
      ];
    }
    return [psis[0] + Math.tan(gamma) * (y - psis[1]), Math.tan(gamma), 0];
  }
  return { knots, radii: [r1, r2], at };
}
