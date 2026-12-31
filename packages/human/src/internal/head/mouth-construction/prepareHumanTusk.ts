import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanToothPlacement,
  IAutoMovieHumanTusk,
} from "@automovie/interface";

import { humanToothCrownSections } from "./humanToothCrownSections";

/**
 * Turn a crown's cross sections in the plane of its own axis and outward
 * direction. The centre of each section lies on the chord at half the
 * swept angle. Its sinc factor also gives the straight limit without
 * subtracting cosines near zero.
 *
 * @reference [Pollock et al., 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12506857/),
 *   measuring curvature as the angle at the centre of the tooth's circular arc.
 */
export function prepareHumanTusk(
  tooth: IAutoMovieHumanToothPlacement,
  tusk: IAutoMovieHumanTusk,
  accuracy: number,
  notes: IAutoMovieConstructionDiagnostic[],
): IArc | undefined {
  const { axis, u, v, rows } = humanToothCrownSections(tooth);
  const root: readonly AutoMovieVector2Tuple[] = rows[0]!.outline;
  const { exposedLength: length, taper } = tusk;
  const splay: number = AutoMovieGeometryMath.radians(tusk.splay);
  const turn: number = AutoMovieGeometryMath.radians(tusk.curvature);
  const bend: number = Math.abs(turn);
  const radius: number = Math.max(...root.map(([a, b]) => AutoMovieGeometryMath.hypot(a, b)));
  // Successive normal sections meet at the centre of curvature. The
  // inside wall must stop short of that line even at the widest section.
  const inside: number = Math.max(...root.map(([, b]) => turn * b));
  // For each boundary point the centre contributes L times the turn to
  // its second derivative. The section rotates as it narrows, with first
  // and second scale derivatives bounded by 2 - taper and 2 (1 - taper).
  // Chord error on n equal intervals is at most this bound / (8 n²).
  const bound: number = length * bend + radius * (
    bend * bend + 2 * (2 - taper) * bend + 2 * (1 - taper)
  );
  const intervals: number = Math.max(
    1,
    Math.ceil(Math.sqrt(bound / (8 * accuracy))),
  );
  // Each ring adds two triangles per edge including the two end fans.
  // Reject meshes that would overflow the index array of the combined row.
  const addressable: boolean = 6 * root.length * intervals <= 0xffff_ffff;
  if (length <= inside || !addressable) {
    notes.push({
      node: "mouth.teeth." + tusk.root,
      contract: "a non-folding crown with addressable sections",
      detail: `Requested ${length} mm at ${tusk.curvature} degrees. ` +
        (addressable ? "The inner wall would fold." : "The section indices exceed the mesh address space.") +
        " Kept the original crown.",
    });
    return undefined;
  }
  return {
    root,
    intervals,
    section(share) {
      const half: number = share * turn / 2;
      const chord: number = length * share * (half === 0 ? 1 : AutoMovieGeometryMath.sin(half) / half);
      const angle: number = splay + share * turn;
      return {
        centre: AutoMovieGeometrySolidVector.combine([
          [1, tooth.neck],
          [chord * AutoMovieGeometryMath.cos(splay + half), axis],
          [chord * AutoMovieGeometryMath.sin(splay + half), v],
        ]),
        across: u,
        out: AutoMovieGeometrySolidVector.combine([
          [AutoMovieGeometryMath.cos(angle), v],
          [-AutoMovieGeometryMath.sin(angle), axis],
        ]),
        scale: (1 - share) * (1 + (1 - taper) * share),
      };
    },
  };
}

/** One transverse sketch in the frame of a circular centre line. */
interface ISection {
  readonly centre: AutoMovieVector3Tuple;
  readonly across: AutoMovieVector3Tuple;
  readonly out: AutoMovieVector3Tuple;
  readonly scale: number;
}

interface IArc {
  readonly root: readonly AutoMovieVector2Tuple[];
  readonly intervals: number;
  readonly section: (share: number) => ISection;
}
