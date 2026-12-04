import type { AutoMovieMatrix3Tuple, AutoMovieVector3Tuple, IAutoMovieConstructionRealization, IAutoMovieHumanF1, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { AutoMovieHumanSkinStep } from "../../../skeleton/AutoMovieHumanSkinStep";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";
import type { AutoMovieHumanF1Bind } from "../../../generation/AutoMovieHumanF1Bind";

import type { IJoint } from "./IJoint";
import { NEUTRAL } from "./NEUTRAL";

type IStep = AutoMovieHumanF1Bind.IStep;

export function apply(
  built: IAutoMovieHumanF1.IAssembly,
  target: (name: string) => AutoMovieMatrix3Tuple,
  mesh: Pick<
    IAutoMovieConstructionRealization.IMesh,
    "positions" | "coordinates" | "owners"
  >,
  joints: readonly IJoint[] = NEUTRAL,
): {
  positions: Float64Array;
  moved: { name: string; moved: number; full: number; degrees: number }[];
} {
  const positions: Float64Array = Float64Array.from(mesh.positions);
  const count: number = positions.length / 3;
  const ramp: (x: number) => number = AutoMovieHumanSkinStep.prepareRamp();
  const owner = (v: number): string => mesh.owners[mesh.coordinates[3 * v]!]!;
  const at = (name: string): AutoMovieVector3Tuple => {
    const twin: boolean = name.endsWith("'");
    const p: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.scale(
      AutoMovieHumanF1Placement.point(
        twin ? name.slice(0, -1) : name,
        built.frames,
      ),
      1 / 1000,
    );
    return twin ? [p[0], p[1], -p[2]] : p;
  };
  const receipts: {
    name: string;
    moved: number;
    full: number;
    degrees: number;
  }[] = [];
  for (const joint of joints) {
    const contestShare: (x: number) => number = prepareStep(
      joint.contest,
      ramp,
    );
    const runShare: (x: number) => number = prepareStep(joint.along, ramp);
    const chain: AutoMovieVector3Tuple[] = joint.chain.map(at);
    const rivals: AutoMovieVector3Tuple[][] = joint.rivals.map(
      (r: string[]): AutoMovieVector3Tuple[] => r.map(at),
    );
    const frame = built.frames.get(joint.name)!;
    const parent: string | null | undefined =
      AutoMovieHumanF1Placing.CHAIN.find(
        (segment: IAutoMovieHumanSegmentJoint): boolean =>
          segment.name === joint.name,
      )?.parent;
    if (parent === undefined || parent === null)
      throw new Error("f1 bind: " + joint.name + " has no parent segment");
    // The turn the target rotation adds, in the figure's frame: A_parent R A_joint^T.
    const turn: AutoMovieMatrix3Tuple = AutoMovieHumanSegmentFrame.multiply(
      AutoMovieHumanSegmentFrame.matrix(built.frames.get(parent)!),
      AutoMovieHumanSegmentFrame.multiply(
        target(joint.name),
        AutoMovieHumanSegmentFrame.transpose(
          AutoMovieHumanSegmentFrame.matrix(frame),
        ),
      ),
    );
    const theta: number = Math.acos(
      Math.max(
        -1,
        Math.min(1, (turn[0][0] + turn[1][1] + turn[2][2] - 1) / 2),
      ),
    );
    const own: boolean[] = Array.from(
      { length: count },
      (_: unknown, v: number): boolean => joint.owners.test(owner(v)),
    );
    const point = (v: number): AutoMovieVector3Tuple => [
      positions[3 * v]!,
      positions[3 * v + 1]!,
      positions[3 * v + 2]!,
    ];
    // Each capsule's radius: the skin's depth at its first segment's middle, read on the stored side's owned skin.
    const depth = (points: AutoMovieVector3Tuple[]): number => {
      const centre: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.scale(
        AutoMovieHumanSegmentFrame.add(points[0]!, points[1]!),
        0.5,
      );
      let least: number = Infinity;
      for (let v: number = 0; v < count; ++v)
        if (own[v] && positions[3 * v + 2]! >= 0)
          least = Math.min(least, Math.hypot(...AutoMovieHumanSegmentFrame.sub(point(v), centre)));
      return least;
    };
    const radius: number = depth(chain);
    const rivalRadii: number[] = rivals.map(depth);
    let moved: number = 0;
    let full: number = 0;
    // Each side is a joint of its own: the twin's chains, rivals and turn are the stored side's mirrored in the median plane, and
    // every vertex reads both sides in its own coordinates, so no share changes across the plane.
    for (const mirrored of [false, true]) {
      const flip = (q: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
        mirrored ? [q[0], q[1], -q[2]] : q;
      const sideChain: AutoMovieVector3Tuple[] = chain.map(flip);
      const sideRivals: AutoMovieVector3Tuple[][] = rivals.map(
        (r: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple[] => r.map(flip),
      );
      const sidePivot: AutoMovieVector3Tuple = sideChain[0]!;
      const sideTurn: AutoMovieMatrix3Tuple = mirrored
        ? AutoMovieHumanSegmentFrame.multiply(
            MIRROR,
            AutoMovieHumanSegmentFrame.multiply(turn, MIRROR),
          )
        : turn;
      const axis: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
        AutoMovieHumanSegmentFrame.sub(sideChain[1]!, sideChain[0]!),
      );
      for (let v: number = 0; v < count; ++v) {
        if (!own[v]) continue;
        const p: AutoMovieVector3Tuple = point(v);
        const contest: number =
          Math.min(
            ...sideRivals.map(
              (r: AutoMovieVector3Tuple[], k: number): number =>
                distance(p, r) / rivalRadii[k]!,
            ),
          ) -
          distance(p, sideChain) / radius;
        const run: number =
          AutoMovieHumanSegmentFrame.dot(
            AutoMovieHumanSegmentFrame.sub(p, sidePivot),
            axis,
          ) / radius;
        const share: number = contestShare(contest) * runShare(run);
        if (share <= 0) continue;
        const q: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.add(
          p,
          AutoMovieHumanSegmentFrame.scale(
            AutoMovieHumanSegmentFrame.sub(
              AutoMovieHumanSegmentFrame.add(
                sidePivot,
                AutoMovieHumanSegmentFrame.multiplyVector(
                  sideTurn,
                  AutoMovieHumanSegmentFrame.sub(p, sidePivot),
                ),
              ),
              p,
            ),
            share,
          ),
        );
        positions[3 * v] = q[0];
        positions[3 * v + 1] = q[1];
        positions[3 * v + 2] = q[2];
        ++moved;
        if (share >= 0.999) ++full;
      }
    }
    receipts.push({
      name: joint.name,
      moved,
      full,
      degrees: (theta * 180) / Math.PI,
    });
  }
  return { positions, moved: receipts };
}

/*
 * The share a step gives at a value of its own measure.
 */
function prepareStep(
  { at, half }: IStep,
  ramp: (x: number) => number,
): (x: number) => number {
  return (x: number): number =>
    ramp(Math.max(-1, Math.min(1, (x - at) / half)));
}

/** The reflection in the median plane `z = 0`. */
const MIRROR: AutoMovieMatrix3Tuple = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, -1],
];

/** A point's least distance to a polyline. */
function distance(
  p: AutoMovieVector3Tuple,
  points: readonly AutoMovieVector3Tuple[],
): number {
  let least: number = Infinity;
  for (let i: number = 1; i < points.length; ++i) {
    const a: AutoMovieVector3Tuple = points[i - 1]!;
    const e: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
      points[i]!,
      a,
    );
    const t: number = Math.max(
      0,
      Math.min(
        1,
        AutoMovieHumanSegmentFrame.dot(AutoMovieHumanSegmentFrame.sub(p, a), e) / AutoMovieHumanSegmentFrame.dot(e, e),
      ),
    );
    least = Math.min(least, Math.hypot(...AutoMovieHumanSegmentFrame.sub(AutoMovieHumanSegmentFrame.sub(p, a), AutoMovieHumanSegmentFrame.scale(e, t))));
  }
  return least;
}
