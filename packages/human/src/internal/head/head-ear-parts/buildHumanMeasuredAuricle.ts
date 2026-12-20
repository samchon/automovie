import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadEarFrame,
  IAutoMovieHumanHeadFeatures,
  IAutoMovieHumanHeadLayout,
  IAutoMovieLoftRelief,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanConicLoftPart } from "../../conic/conic-loft/humanConicLoftPart";
import { buildHumanPortLoopFromOutline } from "../../native-body/port-loop/buildHumanPortLoopFromOutline";
import { buildHumanAuricleFamily } from "../auricle/buildHumanAuricleFamily";
import { fitHumanAuricleOutline } from "./fitHumanAuricleOutline";

/**
 * Follow each cut from its scalp port up the back of the ear, over the
 * rolled rim and into the bowl. A station identifies a ring, not a height.
 */
export function buildHumanMeasuredAuricle(
  plan: IAutoMovieHumanHeadLayout,
  mass: IAutoMovieViewPart,
  f: IAutoMovieHumanHeadEarFrame.IFrame,
): IAutoMovieHumanHeadFeatures.IFeature {
  // One quarter of the narrowest visible fold. The rolled rim alone
  // bounds the row count below, before allocating any phase samples.
  const pitch = Math.min(f.helixWidth, f.scaphaWidth, f.antihelixWidth) / 4;
  const roll = Math.PI * Math.max(f.helixWidth, f.plateThickness) / 2;
  const count = 4 * Math.ceil(Math.PI * f.length / (2 * pitch));
  const limit = AutoMovieGeometryMath.pow(2, 32);
  if (!(count >= 8 && (count + 3) * (Math.ceil(2 * roll / pitch) + 11) < limit))
    throw new Error("The measured auricle cannot be sampled at its fold pitch");
  const { cuts, seat } = fitHumanAuricleOutline(f, plan, mass, count);
  const { major, minor } = cuts;
  const { sign, plateThickness } = f;
  const name = sign > 0 ? "auricle.left" : "auricle.right";
  const back = major;
  const rim = back + roll;
  const pole = rim + major;
  const intervals = Math.ceil(2 * pole / pitch);
  const ds = pole / intervals;
  // Cubic Greville samples need three repeated phase controls and support
  // past both path ends. The pole builder clamps the terminal rows.
  const columns = count + 3;
  const rows = intervals + 11;
  if (!(intervals >= 8 && rows * columns < limit))
    throw new Error("The measured auricle cannot be sampled at its fold pitch");
  const normal: AutoMovieVector3Tuple = [0, 0, sign];
  function net(
    suffix: string,
    axis: AutoMovieVector3Tuple,
  ): IAutoMovieLoftRelief {
    return {
      name: name + suffix,
      stations: { start: -4 * ds, end: pole + 4 * ds },
      phases: { start: 0, end: 2 * Math.PI },
      axis,
      rows,
      columns,
      heights: new Array<number>(rows * columns).fill(0),
    };
  }
  const radius = net(".radius", [-seat.along[0], -seat.along[1], 0]);
  radius.turn = [sign * seat.across[0], sign * seat.across[1], 0];
  const height = net(".height", normal);
  const curvature = 6 * f.conchaDepth / (seat.root * seat.root);
  // Keep the full terminal sample under the quadratic polar cap. Its
  // station length scales with the square of the radius.
  const capRadius = ds;
  const capLength = curvature * capRadius * capRadius / 2;
  const last = pole - capLength;
  function reference(station: number): number {
    return capRadius + (last - station) * minor / major;
  }
  const { rays, outline } = seat.port();
  for (const [column, { cut, start }] of rays.entries()) {
    const slope = cut.x * seat.slopeU + cut.y * seat.slopeV;
    const edge = cut.height(cut.crest);
    for (let row = 3; row < rows - 3; ++row) {
      const station = ds * (row - 5);
      let radial: number;
      let axial: number;
      if (station < back) {
        // A quadratic departure lifts the sheet off the actual scalp
        // before spreading out to the rim. The back shares the front fold.
        const t = station / back;
        const share = cuts.ramp(t);
        radial = seat.root + (cut.crest - seat.root) * t * t;
        axial = (1 - share) * (start - seat.floor + plateThickness * t) +
          share * (cut.height(radial) + slope * radial - plateThickness);
      } else if (station < rim) {
        const angle = Math.PI * (station - back) / (rim - back);
        radial = cut.crest + cut.roll * Math.sin(angle);
        axial =
          edge + slope * radial - plateThickness * (1 +
          Math.cos(angle)) / 2;
      } else {
        radial =
          capRadius + (cut.crest -
          capRadius) * (last -
          station) / (last -
          rim);
        axial = cut.height(radial) + slope * radial;
      }
      const index = row * columns + column;
      radius.heights[index] = radial - reference(station);
      height.heights[index] = axial + pole - station;
      if (column < 3) {
        radius.heights[index + count] = radius.heights[index]!;
        height.heights[index + count] = height.heights[index]!;
      }
    }
  }
  const blend = pole - 6 * ds;
  const knots = [0, back, rim, blend, last];
  const values = [1, 0, 0, 1, -1, 0, 0, -1].map((direction) =>
    knots.map((t) => direction * reference(t)),
  );
  for (let i = 0; i < 4; i++) values.push(knots.map(() => Math.SQRT2 - 1));
  const family = buildHumanAuricleFamily({
    name,
    centres: [
      [seat.x, seat.y, sign * (seat.floor - pole)],
      [seat.x, seat.y, sign * seat.floor],
    ],
    up: seat.along,
    knots,
    values,
    pitch,
    turn: pitch / major,
    radiusRelief: radius,
    heightRelief: height,
    poleAxis: normal,
    conchaFloor: {
      poleStationMm: pole,
      capLengthMm: capLength,
      capRadiusMm: capRadius,
      capRings: 6,
      blendStartStationMm: blend,
      coreStartStationMm: pole - 3 * ds,
      bowlCurvaturePerMm: curvature,
      tangentPlaneCoupling: 1,
      poleReliefRows: 24,
      poleReliefColumns: columns,
    },
  });
  // The conic cap inserts its exact starting station.
  const stations = Array.from(
    { length: intervals },
    (_, i) => i * last / intervals,
  );
  return {
    part: humanConicLoftPart(family, stations),
    parent: mass.name,
    join: {
      type: "port",
      loop: buildHumanPortLoopFromOutline(
        outline,
        count,
        plateThickness,
        Math.abs(seat.seat[2]),
        -1,
      ),
      rail: plateThickness / 1000,
      count,
      rows: Math.ceil(plateThickness / pitch),
    },
    contact: plateThickness,
    seed: seat.seat,
    size: { height: f.length, halfExtent: minor },
  };
}
