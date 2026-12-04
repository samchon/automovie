import { AutoMovieEngineSolidFoot, AutoMovieEngineViewLoft } from "@automovie/engine";
import type { AutoMovieMatrix3Tuple, AutoMovieVector3Tuple, IAutoMovieHumanF1, IAutoMovieSolidFoot, IAutoMovieSolidSurface, IAutoMovieViewLoft } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";
import { AutoMovieHumanThumbAdduction } from "../../../generation/AutoMovieHumanThumbAdduction";

import { FOOT_TOLERANCE } from "./FOOT_TOLERANCE";

export function rotation(
  placed: IAutoMovieHumanF1.IAssembly,
  layer: number,
): AutoMovieMatrix3Tuple {
  const thumb: IAutoMovieHumanF1.IDigit | undefined = placed.digits.find(
    (digit: IAutoMovieHumanF1.IDigit): boolean =>
      digit.family.name === "finger.thumb",
  );
  if (thumb === undefined) throw new Error("f1 has no thumb");
  const thumbLoft: IAutoMovieViewLoft.IResult = AutoMovieEngineViewLoft.create(
    AutoMovieHumanConicLoft.source(thumb.family),
  );
  const handLoft: IAutoMovieViewLoft.IResult = AutoMovieEngineViewLoft.create(
    AutoMovieHumanConicLoft.source(placed.body.hand),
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
      ...AutoMovieHumanSegmentFrame.sub(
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
        const d: number = AutoMovieHumanSegmentFrame.dot(
          AutoMovieHumanSegmentFrame.sub(p, q),
          AutoMovieHumanSegmentFrame.sub(p, q),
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
      FOOT_TOLERANCE,
    );
    if (foot === null) return false;
    const jet: IAutoMovieSolidSurface.IJet = handSheet.jet(foot.u, foot.v);
    const normal: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
      AutoMovieHumanSegmentFrame.cross(jet.u, jet.v),
    );
    const outward: number =
      AutoMovieHumanSegmentFrame.dot(AutoMovieHumanSegmentFrame.sub(jet.p, centres[k]!), normal) >= 0
        ? 1
        : -1;
    return outward * AutoMovieHumanSegmentFrame.dot(AutoMovieHumanSegmentFrame.sub(q, jet.p), normal) < 0;
  };

  // The thumb's reference direction and the index metacarpal's line.
  const at = (name: string): AutoMovieVector3Tuple =>
    AutoMovieHumanF1Placement.point(name, placed.frames);
  const joint: AutoMovieVector3Tuple = at("thumb1");
  const own: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
    AutoMovieHumanSegmentFrame.sub(at("thumb2"), joint),
  );
  const index: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
    AutoMovieHumanSegmentFrame.sub(at("index1"), at("hand")),
  );
  const { along } = AutoMovieHumanThumbAdduction.line(
    own,
    index,
    (candidate: AutoMovieVector3Tuple): boolean => {
      const turn: AutoMovieMatrix3Tuple = arc(own, candidate);
      return skin.every(
        (p: AutoMovieVector3Tuple): boolean =>
          !inside(AutoMovieHumanSegmentFrame.add(joint, AutoMovieHumanSegmentFrame.multiplyVector(turn, AutoMovieHumanSegmentFrame.sub(p, joint)))),
      );
    },
  );
  return AutoMovieHumanSegmentFrame.multiply(
    AutoMovieHumanSegmentFrame.transpose(
      AutoMovieHumanSegmentFrame.matrix(placed.frames.get("hand")!),
    ),
    AutoMovieHumanSegmentFrame.multiply(
      arc(own, along),
      AutoMovieHumanSegmentFrame.matrix(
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
  return AutoMovieHumanSegmentFrame.scale(
    points.reduce(
      (
        s: AutoMovieVector3Tuple,
        p: AutoMovieVector3Tuple,
      ): AutoMovieVector3Tuple => AutoMovieHumanSegmentFrame.add(s, p),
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
  const c: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.cross(a, b);
  const k: number = 1 / (1 + AutoMovieHumanSegmentFrame.dot(a, b));
  const column = (e: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
    AutoMovieHumanSegmentFrame.add(
      AutoMovieHumanSegmentFrame.add(
        e,
        AutoMovieHumanSegmentFrame.cross(c, e),
      ),
      AutoMovieHumanSegmentFrame.scale(
        AutoMovieHumanSegmentFrame.cross(
          c,
          AutoMovieHumanSegmentFrame.cross(c, e),
        ),
        k,
      ),
    );
  return AutoMovieHumanSegmentFrame.matrix({
    origin: [0, 0, 0],
    axes: [column([1, 0, 0]), column([0, 1, 0]), column([0, 0, 1])],
  });
}
