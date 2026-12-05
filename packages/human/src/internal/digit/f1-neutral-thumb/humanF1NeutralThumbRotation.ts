import { AutoMovieEngineSolidFoot, AutoMovieEngineSolidVector, AutoMovieEngineViewLoft } from "@automovie/engine";
import type { AutoMovieMatrix3Tuple, AutoMovieVector3Tuple, IAutoMovieHumanF1, IAutoMovieSolidFoot, IAutoMovieSolidSurface, IAutoMovieViewLoft } from "@automovie/interface";
import { humanConicLoftSource } from "../../conic/conic-loft/humanConicLoftSource";
import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";
import { HUMAN_F1_NEUTRAL_THUMB_FOOT_TOLERANCE } from "./HUMAN_F1_NEUTRAL_THUMB_FOOT_TOLERANCE";
import { humanSegmentFrameMatrix } from "../../kinematics/segment-frame/humanSegmentFrameMatrix";
import { humanSegmentFrameMultiply } from "../../kinematics/segment-frame/humanSegmentFrameMultiply";
import { humanSegmentFrameMultiplyVector } from "../../kinematics/segment-frame/humanSegmentFrameMultiplyVector";
import { humanSegmentFrameTranspose } from "../../kinematics/segment-frame/humanSegmentFrameTranspose";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import { humanThumbAdductionLine } from "../thumb-adduction/humanThumbAdductionLine";


/**
 * The thumb metacarpal's neutral rotation on the hand.
 *
 * @param placed The assembly at the neutral pose with the thumb metacarpal at
 *   its reference rotation and its two hinges straight.
 * @param layer Station pitch of the sampled rings, the construction's layer
 *   spacing, mm.
 * @returns The relative rotation `A_hand^T A_thumb` for the pose.
 * @throws {Error} If the thumb or the hand does not loft to a finite chart.
 * @evidence contracts/development/implementation.md#principled-implementation Applies the rig's Neutral-0 CMC rule through its shared scan to f1's own thumb and hand sheets, with an exact stationary foot for the inside test.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One scan owner; this function supplies only f1's skins, its clearance test and the frame conversion.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No stored angle, widened admission or substituted thumb: an unclear scan keeps the reference direction.
 * @evidence contracts/development/common.md#meaningful-documentation Names the inputs' pose premise, the root convention and the inside test.
 * @evidence contracts/development/implementation.md#efficient-algorithms Lofts two families once and stops each candidate at its first inside point.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work The rigged skeleton and f1 share `AutoMovieHumanThumbAdduction.line`.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The samples and lofts belong to this call; nothing is retained.
 */
export function humanF1NeutralThumbRotation(
  placed: IAutoMovieHumanF1.IAssembly,
  layer: number,
): AutoMovieMatrix3Tuple {
  const thumb: IAutoMovieHumanF1.IDigit | undefined = placed.digits.find(
    (digit: IAutoMovieHumanF1.IDigit): boolean =>
      digit.family.name === "finger.thumb",
  );
  if (thumb === undefined) throw new Error("f1 has no thumb");
  const thumbLoft: IAutoMovieViewLoft.IResult = AutoMovieEngineViewLoft.create(
    humanConicLoftSource(thumb.family),
  );
  const handLoft: IAutoMovieViewLoft.IResult = AutoMovieEngineViewLoft.create(
    humanConicLoftSource(placed.body.hand),
  );
  const thumbSheet: IAutoMovieSolidSurface | null = thumbLoft.surface;
  const handSheet: IAutoMovieSolidSurface | null = handLoft.surface;
  if (
    thumbSheet?.domain === undefined ||
    handSheet?.domain === undefined ||
    thumbLoft.chain === null ||
    handLoft.chain === null
  )
    throw new Error("f1's thumb or hand does not loft to a finite chart");

  // The thumb's skin strictly past its metacarpophalangeal joint, short of its tip's pole: the ray before it is the thenar, which
  // belongs to the hand's own mass and stands in it at any angle.
  const knots: number[] = thumb.family.knots;
  const skin: AutoMovieVector3Tuple[] = interior(
    Math.hypot(
      ...AutoMovieEngineSolidVector.sub(
        thumb.family.centres[1]!,
        thumb.family.centres[0]!,
      ),
    ),
    knots.at(-1)!,
    layer,
  ).flatMap((y: number): AutoMovieVector3Tuple[] =>
    ring(thumbSheet, y, thumbLoft.chain!.samples),
  );

  // The hand's sampled rings seed the feet and orient the sheet.
  const phases: number = handLoft.chain.samples;
  const stations: number[] = interior(
    handSheet.domain[0],
    handSheet.domain[1],
    layer,
  );
  const rings: AutoMovieVector3Tuple[][] = stations.map(
    (y: number): AutoMovieVector3Tuple[] => ring(handSheet, y, phases),
  );
  const centres: AutoMovieVector3Tuple[] = rings.map(centroid);
  const inside = (q: AutoMovieVector3Tuple): boolean => {
    let k: number = 0;
    let m: number = 0;
    let least: number = Infinity;
    rings.forEach((r: AutoMovieVector3Tuple[], i: number): void =>
      r.forEach((p: AutoMovieVector3Tuple, j: number): void => {
        const d: number = AutoMovieEngineSolidVector.dot(
          AutoMovieEngineSolidVector.sub(p, q),
          AutoMovieEngineSolidVector.sub(p, q),
        );
        if (d < least) {
          least = d;
          k = i;
          m = j;
        }
      }),
    );
    const foot: IAutoMovieSolidFoot.IFoot | null = AutoMovieEngineSolidFoot.of(
      handSheet,
      q,
      [stations[k]!, (2 * Math.PI * m) / phases],
      HUMAN_F1_NEUTRAL_THUMB_FOOT_TOLERANCE,
    );
    if (foot === null) return false;
    const jet: IAutoMovieSolidSurface.IJet = handSheet.jet(foot.u, foot.v);
    const normal: AutoMovieVector3Tuple = humanSegmentFrameUnit(
      AutoMovieEngineSolidVector.cross(jet.u, jet.v),
    );
    const outward: number =
      AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(jet.p, centres[k]!), normal) >= 0
        ? 1
        : -1;
    return outward * AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(q, jet.p), normal) < 0;
  };

  // The thumb's reference direction and the index metacarpal's line.
  const at = (name: string): AutoMovieVector3Tuple =>
    humanF1PlacementPoint(name, placed.frames);
  const joint: AutoMovieVector3Tuple = at("thumb1");
  const own: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieEngineSolidVector.sub(at("thumb2"), joint),
  );
  const index: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieEngineSolidVector.sub(at("index1"), at("hand")),
  );
  const { along } = humanThumbAdductionLine(
    own,
    index,
    (candidate: AutoMovieVector3Tuple): boolean => {
      const turn: AutoMovieMatrix3Tuple = arc(own, candidate);
      return skin.every(
        (p: AutoMovieVector3Tuple): boolean =>
          !inside(AutoMovieEngineSolidVector.add(joint, humanSegmentFrameMultiplyVector(turn, AutoMovieEngineSolidVector.sub(p, joint)))),
      );
    },
  );
  return humanSegmentFrameMultiply(
    humanSegmentFrameTranspose(
      humanSegmentFrameMatrix(placed.frames.get("hand")!),
    ),
    humanSegmentFrameMultiply(
      arc(own, along),
      humanSegmentFrameMatrix(
        placed.frames.get("thumb.metacarpal")!,
      ),
    ),
  );
}

/** Stations strictly inside `(from, to)` at most `pitch` apart. */
function interior(from: number, to: number, pitch: number): number[] {
  const count: number = Math.max(1, Math.ceil((to - from) / pitch) - 1);
  return Array.from(
    { length: count },
    (_: unknown, k: number): number =>
      from + ((to - from) * (k + 1)) / (count + 1),
  );
}

/** A sheet's ring at a station, on uniform phases. */
function ring(
  sheet: IAutoMovieSolidSurface,
  y: number,
  phases: number,
): AutoMovieVector3Tuple[] {
  return Array.from(
    { length: phases },
    (_: unknown, m: number): AutoMovieVector3Tuple =>
      sheet.jet(y, (2 * Math.PI * m) / phases).p,
  );
}

/** The mean of points. */
function centroid(
  points: readonly AutoMovieVector3Tuple[],
): AutoMovieVector3Tuple {
  return AutoMovieEngineSolidVector.scale(
    points.reduce(
      (
        s: AutoMovieVector3Tuple,
        p: AutoMovieVector3Tuple,
      ): AutoMovieVector3Tuple => AutoMovieEngineSolidVector.add(s, p),
      [0, 0, 0],
    ),
    1 / points.length,
  );
}

/** The least turn taking unit `a` to unit `b`, by Rodrigues' formula. */
function arc(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): AutoMovieMatrix3Tuple {
  const c: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(a, b);
  const k: number = 1 / (1 + AutoMovieEngineSolidVector.dot(a, b));
  const column = (e: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
    AutoMovieEngineSolidVector.add(
      AutoMovieEngineSolidVector.add(
        e,
        AutoMovieEngineSolidVector.cross(c, e),
      ),
      AutoMovieEngineSolidVector.scale(
        AutoMovieEngineSolidVector.cross(
          c,
          AutoMovieEngineSolidVector.cross(c, e),
        ),
        k,
      ),
    );
  return humanSegmentFrameMatrix({
    origin: [0, 0, 0],
    axes: [column([1, 0, 0]), column([0, 1, 0]), column([0, 0, 1])],
  });
}
