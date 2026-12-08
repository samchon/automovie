import { AutoMovieEngineLoftRelief } from "@automovie/engine";
import type {
  IAutoMovieHumanChordArc,
  IAutoMovieHumanLegGuides,
  IAutoMovieHumanLegTube,
  IAutoMovieHumanSeamKnot,
  IAutoMoviePolarSector,
} from "@automovie/interface";

import { humanChordArcJet } from "../../loft-curves/chord-arc/humanChordArcJet";
import { humanGuidePublish } from "../../loft-sampling/guide-publish/humanGuidePublish";
import { humanSeamCarveDent } from "../../seam/seam-carve/humanSeamCarveDent";
import { humanSeamKnotAssemble } from "../../seam/seam-knot/humanSeamKnotAssemble";
import { humanSeamUnionBump } from "../../seam/seam-union/humanSeamUnionBump";
import { humanLegGuidesShape } from "../leg-guides/humanLegGuidesShape";
import { humanLegHullGirth } from "../leg-hull/humanLegHullGirth";
import { HUMAN_LEG_TUBE_COUNT } from "./HUMAN_LEG_TUBE_COUNT";
import { HUMAN_LEG_TUBE_SPANS } from "./HUMAN_LEG_TUBE_SPANS";

/**
 * The tube.
 *
 * @param input The joints, the girth law and the reliefs.
 * @returns The section at a station.
 */
export function humanLegTubeOf(
  input: IAutoMovieHumanLegTube.IInput,
): IAutoMovieHumanLegTube.OfResult {
  const shape: (s: number) => IAutoMovieHumanLegGuides.IShape =
    humanLegGuidesShape(input.bones, input.ends);
  const h: number = (2 * Math.PI) / HUMAN_LEG_TUBE_COUNT;
  return (s: number): IAutoMovieHumanLegTube.ISection => {
    const own: IAutoMovieHumanLegGuides.IShape = shape(s);
    const ends: IAutoMovieHumanChordArc.IEnd[] = own.guides.map(
      (g: IAutoMoviePolarSector.IGuide): IAutoMovieHumanChordArc.IEnd =>
        humanGuidePublish(g),
    );
    const count: number = ends.length;

    // The unit shape at the knots: each sector's arc between its guides.
    const unit: [number, number][] = Array.from(
      { length: HUMAN_LEG_TUBE_COUNT },
      (_: unknown, m: number): [number, number] => {
        const j: number = Math.floor(m / HUMAN_LEG_TUBE_SPANS);
        const p: number[] = humanChordArcJet(
          ends[j]!,
          ends[(j + 1) % count]!,
          own.fullness[j]!,
          (m - j * HUMAN_LEG_TUBE_SPANS) / HUMAN_LEG_TUBE_SPANS,
        )[0];
        return [p[0]!, p[1]!];
      },
    );

    // Each relief's radial height at the knot: its height along its own axis
    // read on the knot's outward ray. A relief whose axis points out of the
    // leg at its centre adds volume, one whose axis points in is a declared
    // recess.
    const rise: number[] = new Array<number>(HUMAN_LEG_TUBE_COUNT).fill(0);
    const sink: number[] = new Array<number>(HUMAN_LEG_TUBE_COUNT).fill(0);
    unit.forEach((p: [number, number], m: number): void => {
      const length: number = Math.hypot(p[0], p[1]);
      const e: [number, number] = [p[0] / length, p[1] / length];
      for (const r of input.reliefs) {
        const height: number = AutoMovieEngineLoftRelief.height(r, s, m * h)[0];
        if (height === 0) continue;
        const middle: number = r.phases.start + (r.phases.end - r.phases.start) / 2;
        const additive: boolean =
          r.axis[0] * Math.cos(middle) + r.axis[2] * Math.sin(middle) > 0;
        const radial: number = height * (r.axis[0] * e[0] + r.axis[2] * e[1]);
        if (additive) rise[m] = rise[m]! + Math.max(0, radial);
        else sink[m] = sink[m]! + Math.min(0, radial);
      }
    });

    // The scale that makes the emitted section's taut girth the law's. The
    // base is the guides' envelope; the reliefs join it by the shared
    // operators, the bumps by adding volume only and the recesses by
    // removing it, along each knot's own ray. They are fixed in millimetres,
    // so the hull is not linear in K and a fixed point settles it.
    const target: number = input.girth(s);
    function place(k: number): [number, number][] {
      return unit.map((p: [number, number], m: number): [number, number] => {
        const base: number = k * Math.hypot(p[0], p[1]);
        const r: number = humanSeamCarveDent(
          humanSeamUnionBump(base, rise[m]!),
          sink[m]!,
        );
        return [
          (p[0] * r) / Math.hypot(p[0], p[1]),
          (p[1] * r) / Math.hypot(p[0], p[1]),
        ];
      });
    }
    let scale: number = target / humanLegHullGirth(unit);
    for (let i: number = 0; i < 8; i++)
      scale *= target / humanLegHullGirth(place(scale));
    const points: [number, number][] = place(scale);

    // The spline's control points: the guides write their jets exactly, scaled.
    function chord(j: number): number {
      const a: readonly number[] = ends[j]!.point;
      const b: readonly number[] = ends[(j + 1) % count]!.point;
      return Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!);
    }
    const guides: IAutoMovieHumanSeamKnot.IGuide[] = ends.map(
      (
        e: IAutoMovieHumanChordArc.IEnd,
        j: number,
      ): IAutoMovieHumanSeamKnot.IGuide => ({
        knot: j * HUMAN_LEG_TUBE_SPANS,
        jet: {
          point: e.point.map((v: number): number => scale * v),
          tangent: [...e.tangent],
          curvature: e.curvature.map((v: number): number => v / scale),
        },
        speed:
          (scale * (chord(j) + chord((j + count - 1) % count))) /
          2 /
          (HUMAN_LEG_TUBE_SPANS * h),
      }),
    );
    const sectors: IAutoMovieHumanSeamKnot.ISector[] = ends.map(
      (
        _: IAutoMovieHumanChordArc.IEnd,
        j: number,
      ): IAutoMovieHumanSeamKnot.ISector => ({
        name: `leg sector ${j}`,
        jet: (t: number): IAutoMovieHumanSeamKnot.Jet => {
          const xi: number = (t - j * HUMAN_LEG_TUBE_SPANS * h) / (HUMAN_LEG_TUBE_SPANS * h);
          const [p, d1, d2]: IAutoMovieHumanChordArc.Jet =
            humanChordArcJet(
              ends[j]!,
              ends[(j + 1) % count]!,
              own.fullness[j]!,
              xi,
            );
          const speed: number = HUMAN_LEG_TUBE_SPANS * h;
          return [
            p.map((v: number): number => scale * v),
            d1.map((v: number): number => (scale * v) / speed),
            d2.map((v: number): number => (scale * v) / (speed * speed)),
          ];
        },
      }),
    );
    const flat: number[] = humanSeamKnotAssemble(
      HUMAN_LEG_TUBE_COUNT,
      guides,
      sectors,
    );

    // The reliefs are smooth fields: added at the control points' knots, as
    // the emitted points' offset from the bare envelope.
    const controls: number[] = flat.map((v: number, i: number): number => {
      const m: number = i % HUMAN_LEG_TUBE_COUNT;
      const c: 0 | 1 = i < HUMAN_LEG_TUBE_COUNT ? 0 : 1;
      return v + points[m]![c] - scale * unit[m]![c];
    });
    return {
      scale,
      girth: humanLegHullGirth(points),
      points,
      controls,
    };
  };
}
