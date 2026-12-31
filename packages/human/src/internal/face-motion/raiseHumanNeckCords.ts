import {
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import { leastHumanShift } from "../skin-rig/leastHumanShift";
import type { IHumanFaceSideStations } from "./IHumanFaceSideStations";
import type { IHumanFaceStations } from "./IHumanFaceStations";
import { sideHumanFaceStations } from "./sideHumanFaceStations";

/**
 * Raise the cords of the neck under its skin, one target for each side.
 *
 * Two cords stand out on a strained neck: the sternomastoid from behind the ear to the joint of
 * the collar bone with the breastbone, and the edge of the platysma from under the jaw to the
 * collar bone. Each is laid as a straight line between two places of this person. The skin over it
 * rises along its own normal, most over the line and less to both sides and to both ends. Skin that
 * lies far off the line, over a thick neck, shows less of it.
 *
 * Calculated: a fixed distance to two lines for each vertex. Nothing is solved.
 *
 * @reference H. Gray, Anatomy of the Human Body, 20th ed., 1918, IV.5a and IV.5b: where the platysma
 *   and the sternomastoid begin and end.
 *
 * @param input The skin in metres with its normals, the stations of the face, the rest places of the
 *   bones, whether a vertex is on the outer skin, and the greatest error of a point that is
 *   allowed, metres.
 * @param notes Hears of a neck whose joints do not say where its cords run.
 * @returns The shifts of `neckTensionRight` and `neckTensionLeft`, by rising vertex.
 */
export function raiseHumanNeckCords({ positions, normals, stations, joints, outer, accuracy }: {
  readonly positions: ArrayLike<number>;
  readonly normals: ArrayLike<number>;
  readonly stations: IHumanFaceStations;
  readonly joints: ReadonlyMap<string, AutoMovieVector3Tuple>;
  readonly outer: (vertex: number) => boolean;
  readonly accuracy: number;
}, notes: IAutoMovieConstructionDiagnostic[]): IAutoMovieMeshMorphTarget[] {
  const leastShift: number = leastHumanShift(accuracy);
  const [skull, neck]: (AutoMovieVector3Tuple | undefined)[] = [
    joints.get("head"),
    joints.get("neck"),
  ];
  const [one, two]: IHumanFaceSideStations[] = [
    sideHumanFaceStations(stations, 1),
    sideHumanFaceStations(stations, -1),
  ];
  const unit: number = AutoMovieGeometrySolidVector.distance(one!.globe, [
    two!.globe[0],
    two!.globe[1],
    -two!.globe[2],
  ]);
  return ([[1, "Right"], [-1, "Left"]] as const).flatMap((
    [side, suffix],
  ): IAutoMovieMeshMorphTarget[] => {
    const own: IHumanFaceSideStations = side === 1 ? one! : two!;
    const name: string = `neckTension${suffix}`;
    const breast: AutoMovieVector3Tuple | undefined = joints.get(side === 1 ? "rightShoulder" : "leftShoulder");
    const arm: AutoMovieVector3Tuple | undefined = joints.get(side === 1 ? "rightUpperArm" : "leftUpperArm");
    const axis: AutoMovieVector3Tuple | null = skull && neck ? AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(neck, skull)) : null;
    /** A station of the face moved by distances between the eyes forward, up and outward. */
    const from = (
      station: AutoMovieVector3Tuple,
      [forward, up, out]: AutoMovieVector3Tuple,
    ): AutoMovieVector3Tuple => [
      station[0] + unit * forward, station[1] + unit * up, side * (station[2] + unit * out),
    ];
    const cords: readonly ICord[] = !skull || !axis || !breast || !arm ? [] : [
      lay(from(own.tragion, MASTOID), breast, STERNOMASTOID),
      lay(from(own.menton, UNDER_JAW), AutoMovieGeometrySolidVector.combine([[1 - COLLAR, breast], [COLLAR, arm]]), PLATYSMA),
    ].flatMap((cord: ICord | null): ICord[] => cord === null ? [] : [cord]);
    if (cords.length < 2) {
      notes.push({
        node: name,
        contract: "the cords of a neck run from the head to the collar bone",
        detail: `The joints of the head, the neck, the ${suffix.toLowerCase()} collar bone and the ${suffix.toLowerCase()} arm do not lie apart, so the strained neck shows ${cords.length} of its 2 cords on this side.`,
      });
      if (cords.length === 0) return [];
    }
    const indices: number[] = [];
    const shifts: number[] = [];
    for (let v: number = 0; v < positions.length / 3; ++v) {
      const at: AutoMovieVector3Tuple = [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!];
      let raise: number = 0;
      for (const cord of cords) raise += rise(cord, at);
      if (raise < leastShift || !outer(v)) continue;
      indices.push(v);
      for (let k: number = 0; k < 3; ++k)
        shifts.push(raise * normals[3 * v + k]!);
    }
    return [{ name, indices, positions: shifts, normals: null }];

    /** A line with its direction, or nothing between two places that are one. */
    function lay(
      start: AutoMovieVector3Tuple,
      end: AutoMovieVector3Tuple,
      form: ICord["form"],
    ): ICord | null {
      const along: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(end, start));
      return along && { start, along, length: AutoMovieGeometrySolidVector.distance(start, end), form };
    }

    /** How far one cord lifts the skin at a place, metres. */
    function rise(
      { start, along, length, form }: ICord,
      at: AutoMovieVector3Tuple,
    ): number {
      const far: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(at, start);
      const share: number = AutoMovieGeometrySolidVector.dot(far, along) / length;
      if (share <= 0 || share >= 1) return 0;
      const foot: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([[1, start], [share * length, along]]);
      // The way out of the neck at this place of the cord, square to the cord.
      const off: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(foot, skull!);
      const away: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([[1, off], [-AutoMovieGeometrySolidVector.dot(off, axis!), axis!]]);
      const out: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.combine([[1, away], [-AutoMovieGeometrySolidVector.dot(away, along), along]]));
      if (out === null) return 0;
      const beside: number = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(at, foot), AutoMovieGeometrySolidVector.cross(along, out)) / (unit * form.breadth);
      if (Math.abs(beside) >= 1) return 0;
      const { smoothstepBetween: step } = AutoMovieGeometryUnitStepOperations;
      const depth: number = Math.abs(AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(at, foot), out)) / unit;
      const profile: number = 1 - beside * beside;
      return unit * form.height * (profile * profile) *
        step(0, ENDS.top, share) * step(1, 1 - ENDS.bottom, share) * step(DEPTH.none, DEPTH.whole, depth);
    }
  });
}

/** A cord as it runs under the skin of one side. */
interface ICord {
  readonly start: AutoMovieVector3Tuple;
  readonly along: AutoMovieVector3Tuple;

  /** Metres. */
  readonly length: number;

  /** Half its breadth and its height at full strain, in distances between the eyes. */
  readonly form: { readonly breadth: number; readonly height: number };
}

/** ESTIMATE: the tip of the mastoid process from the tragion, in distances between the eyes. */
const MASTOID: AutoMovieVector3Tuple = [-0.3, -0.4, -0.1];

/** ESTIMATE: where the platysma leaves the jaw from the menton, in distances between the eyes. */
const UNDER_JAW: AutoMovieVector3Tuple = [-0.6, -0.1, 0.35];

/** ESTIMATE: how far out on the collar bone the edge of the platysma ends, a share of its length. */
const COLLAR: number = 0.3;

/** ESTIMATE: 20 mm broad and 3.7 mm high on an adult. Bounds of the height: 0 and 10 mm, the thickness of the muscle. */
const STERNOMASTOID: ICord["form"] = { breadth: 0.16, height: 0.06 };

/** ESTIMATE: 11 mm broad and 3 mm high on an adult, a fold of skin over a thin sheet of muscle. */
const PLATYSMA: ICord["form"] = { breadth: 0.09, height: 0.05 };

/** ESTIMATE: shares of a cord over which it comes out of the skin at its two ends. */
const ENDS: { readonly top: number; readonly bottom: number } = {
  top: 0.25,
  bottom: 0.15,
};

/**
 * ESTIMATE: how far the skin may lie off the line of a cord to show it whole or not at all, in
 * distances between the eyes. The line cuts the curve of the neck by up to the first of them.
 */
const DEPTH: { readonly whole: number; readonly none: number } = {
  whole: 0.35,
  none: 0.6,
};
