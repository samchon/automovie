import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  IAutoMovieConstructionSplitBand,
} from "../../geometry/construction/IAutoMovieConstructionSplitBand";
import type {
  IAutoMovieConstructionSplitBandTrace,
} from "../../geometry/construction/IAutoMovieConstructionSplitBandTrace";
import type {
  IAutoMovieConstructionSplitSeam,
} from "../../geometry/construction/IAutoMovieConstructionSplitSeam";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieBlendCrossJet } from "../../geometry/solid/IAutoMovieBlendCrossJet";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometryUnitStepOperations from "../../operations/AutoMovieGeometryUnitStepOperations";
import type { IPreparedConstructionSkinCut } from "../construction-skin/IPreparedConstructionSkinCut";
import { solidRibbonFromJet } from "../solid-join/solidRibbonFromJet";
import { stripConstructionSplitBand } from "./stripConstructionSplitBand";
import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const smootherstep = AutoMovieGeometryUnitStepOperations.smootherstep;

/** Build one band on exactly `input.count` columns. */
export function createConstructionSplitBandBuild(
  input: IAutoMovieConstructionSplitBand.IInput,
  trace?: IAutoMovieConstructionSplitBandTrace.Sink,
  railPoint?: IPreparedConstructionSkinCut["pointAt"],
): IAutoMovieResult<IAutoMovieConstructionSplitBand.IBand, IAutoMovieGeometryError, null> {
  const n: number = input.count;
  const m: number = n / 2;
  const [alpha, beta]: [number, number] = input.arc;
  const hostPhases: number[] = Array.from(
    { length: m + 1 },
    (_: unknown, k: number): number => alpha + ((beta - alpha) * k) / m,
  );
  const ring: IAutoMovieSolidSurface.IJet[] = [];
  for (const phase of hostPhases) {
    const sampled = input.host.surface.jet(input.host.station, phase);
    if (!sampled.success) return sampled;
    ring.push(sampled.value);
  }
  const start: AutoMovieVector3Tuple = ring[0]!.p;
  const finish: AutoMovieVector3Tuple = ring[m]!.p;
  // A curved seam: chord column k stands at the share `(k - m) / m` of the
  // seam's length from `finish`; the seam's own share runs from its first
  // end, which is this band's `start` for the band whose arc leaves it
  // (child 0) and its `finish` for the other, so both bands read the same
  // points (band 0's column k is band 1's `3 m - k`).
  const seam: IAutoMovieConstructionSplitBand.IInput["seam"] = input.seam;
  const reversed: boolean =
    seam !== undefined &&
    AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(seam.curve.ends[0], finish)) >
      AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(seam.curve.ends[0], start));
  const seamAt: (IAutoMovieConstructionSplitSeam.IPoint | null)[] =
    Array.from(
      { length: n },
      (
        _: unknown,
        k: number,
      ): IAutoMovieConstructionSplitSeam.IPoint | null =>
        seam === undefined || k <= m
          ? null
          : seam.curve.at(reversed ? 1 - (k - m) / m : (k - m) / m),
    );
  const loop: AutoMovieVector3Tuple[] = Array.from(
    { length: n },
    (_: unknown, k: number): AutoMovieVector3Tuple =>
      k <= m
        ? [...ring[k]!.p]
        : (seamAt[k]?.point ??
          AutoMovieGeometrySolidVector.add(finish, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(start, finish), (k - m) / m))),
  );
  // The start ribbon: the host's 2-jet leaving its end on the arc; on the
  // chord the declared ruling in the end section's plane, square to the
  // chord, toward this band's own arc. The two bands then leave their
  // shared chord in opposite directions with the end plane as their common
  // tangent plane, G1 across the seam (the crotch's underside a saddle
  // facing out along the end normal). A ruling along the end normal would
  // send both bands off the chord in the same direction: two sheets
  // tangent back to back, a tent along the seam.
  const along: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
    AutoMovieGeometrySolidVector.sub(start, finish),
  );
  const toward: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
    ring[Math.floor(m / 2)]!.p,
    AutoMovieGeometrySolidVector.scale(
      AutoMovieGeometrySolidVector.add(start, finish),
      0.5,
    ),
  );
  // A curved seam's ruling: the seam plane's normal toward this band's arc.
  const lateral: AutoMovieVector3Tuple | null =
    seam !== undefined
      ? AutoMovieGeometrySolidVector.dot(seam.curve.normal, toward) === 0
        ? null
        : AutoMovieGeometrySolidVector.scale(
            seam.curve.normal,
            Math.sign(
              AutoMovieGeometrySolidVector.dot(seam.curve.normal, toward),
            ),
          )
      : along === null
        ? null
        : AutoMovieGeometrySolidVector.unit(
            AutoMovieGeometrySolidVector.sub(
              AutoMovieGeometrySolidVector.sub(
                toward,
                AutoMovieGeometrySolidVector.scale(
                  along,
                  AutoMovieGeometrySolidVector.dot(toward, along),
                ),
              ),
              AutoMovieGeometrySolidVector.scale(
                input.normal,
                AutoMovieGeometrySolidVector.dot(toward, input.normal),
              ),
            ),
          );
  if (lateral === null)
    return refuseGeometry("construction", seam === undefined
          ? "the chord gives no direction square to it in the end plane toward the arc"
          : "the seam plane holds the direction toward the band's arc");
  // Bound after the refusal, so the hoisted reader below sees a present
  // ruling.
  const ruling: AutoMovieVector3Tuple = lateral;
  // The ribbons' turn at the forks (`IAutoMovieConstructionSplit.IProfile`):
  // `pi / 4` at a fork, falling by the quintic smoothstep to 0 at `corner`
  // of clock from it, so the ribbon fields stay C2 along the loop.
  const step: number = (2 * Math.PI) / n;
  /** Fade a fork's share by clock distance: 1 at the fork, 0 by `corner`. */
  function share(d: number): number {
    if (seam === undefined || d >= seam.corner) return 0;
    return 1 - smootherstep(d / seam.corner);
  }
  /** Read column `k`'s near cross jet, on the seam past column `m`. */
  function near(
    k: number,
    L: number,
  ): IAutoMovieResult<IAutoMovieBlendCrossJet, IAutoMovieGeometryError, null> {
    if (k > m) {
      const reading: IAutoMovieConstructionSplitSeam.IPoint | null =
        seamAt[k] ?? null;
      if (reading === null)
        return {
          success: true,
          value: {
            point: loop[k]!,
            first: AutoMovieGeometrySolidVector.scale(ruling, L),
            second: [0, 0, 0],
          },
        };
      // On the seam: from the ruling toward the seam's direction away from
      // the nearer fork. Rising share from `finish` is the seam's tangent
      // unless the seam runs the other way.
      const fromFinish: number = (k - m) * step;
      const fromStart: number = (n - k) * step;
      const angle: number =
        (Math.PI / 4) * share(Math.min(fromFinish, fromStart));
      const away: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
        reading.tangent,
        (fromFinish <= fromStart ? 1 : -1) * (reversed ? -1 : 1),
      );
      return {
        success: true,
        value: {
          point: loop[k]!,
          first: AutoMovieGeometrySolidVector.scale(
            AutoMovieGeometrySolidVector.add(
              AutoMovieGeometrySolidVector.scale(ruling, cosBinary64(angle)),
              AutoMovieGeometrySolidVector.scale(away, sinBinary64(angle)),
            ),
            L,
          ),
          second: [0, 0, 0],
        },
      };
    }
    const hostSpeed: number = AutoMovieGeometrySolidVector.norm(ring[k]!.u);
    if (hostSpeed <= 0)
      return refuseGeometry("construction", `column ${k}: the host's station speed vanishes at its end`);
    const own: IAutoMovieBlendCrossJet = solidRibbonFromJet(
      ring[k]!,
      input.host.into,
      0,
      L / hostSpeed,
    );
    const w: number = share(Math.min(k, m - k) * step);
    if (w === 0) return { success: true, value: own };
    // On the arc: from the host's own ribbon toward the ruling, inside the
    // host's tangent plane (the ruling's part square to the host normal and
    // to the ribbon). Read the second derivative in that turned direction
    // on the same host surface.
    const ahead: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
      own.first,
    );
    const normal: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
      AutoMovieGeometrySolidVector.cross(ring[k]!.u, ring[k]!.v),
    );
    if (ahead === null || normal === null)
      return refuseGeometry("construction", `column ${k}: the host's tangent plane is degenerate`);
    const side: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
      AutoMovieGeometrySolidVector.sub(
        AutoMovieGeometrySolidVector.sub(
          ruling,
          AutoMovieGeometrySolidVector.scale(
            normal,
            AutoMovieGeometrySolidVector.dot(ruling, normal),
          ),
        ),
        AutoMovieGeometrySolidVector.scale(
          ahead,
          AutoMovieGeometrySolidVector.dot(ruling, ahead),
        ),
      ),
    );
    if (side === null)
      return refuseGeometry("construction", `column ${k}: the seam's ruling has no direction in the host's tangent plane square to its ribbon`);
    const angle: number = (Math.PI / 4) * w;
    const V = AutoMovieGeometrySolidVector;
    const first: AutoMovieVector3Tuple = V.scale(
      V.add(V.scale(ahead, cosBinary64(angle)), V.scale(side, sinBinary64(angle))),
      L,
    );
    const { u, v, uu, uv, vv } = ring[k]!;
    const area: number = V.dot(V.cross(u, v), normal);
    const du: number = V.dot(V.cross(first, v), normal) / area;
    const dv: number = V.dot(V.cross(u, first), normal) / area;
    return {
      success: true,
      value: {
        point: own.point,
        first,
        second: V.combine([
          [du * du, uu],
          [2 * du * dv, uv],
          [dv * dv, vv],
        ]),
      },
    };
  }
  // The outward side: the host's outward normal at column 0.
  const outward: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
    AutoMovieGeometrySolidVector.scale(
      AutoMovieGeometrySolidVector.cross(ring[0]!.u, ring[0]!.v),
      input.host.surface.orientation,
    ),
  );
  if (outward === null)
    return refuseGeometry("construction", "the host's tangent plane at the arc's start is degenerate");
  const made: IAutoMovieResult<IAutoMovieConstructionSplitBand.IStrip, IAutoMovieGeometryError, null> =
    stripConstructionSplitBand(
      input.name,
      loop,
      near,
      outward,
      input.child,
      input.crease,
      input.correspondence ?? "angle",
      "common",
      [],
      trace,
      railPoint,
    );
  return !made.success
    ? made
    : { success: true, value: { ...made.value, hostPhases } };
}
