import {
  AutoMovieGeometrySolidTrim,
  AutoMovieGeometryViewCurves,
} from "@automovie/geometry";
import type {
  IAutoMovieConstructionNode,
  IAutoMovieConstructionTrim,
  IAutoMovieHumanEyelid,
  IAutoMovieHumanHeadComposer,
  IAutoMovieHumanHeadLane,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanEyeGlobeDimensions } from "../eye-globe/humanEyeGlobeDimensions";
import { humanHeadEyeMargin } from "../head-eye-margin/humanHeadEyeMargin";
import { humanHeadMassPartFrontReading } from "../head-mass-part/humanHeadMassPartFrontReading";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../head-prior/HUMAN_HEAD_PRIOR_PRIOR";
import { humanHeadTreeLeaf } from "../head-tree/humanHeadTreeLeaf";
import { humanHeadTreeOf } from "../head-tree/humanHeadTreeOf";
import { humanEyelidColumns } from "./humanEyelidColumns";
import { humanEyelidRule } from "./humanEyelidRule";

/**
 * Place a pair of eyelid rims on the original head wall. The input tree
 * contains the nasal and oral joins, without the closed-orbit cutters.
 * Coordinates stay in the head's +X forward, +Y up, +Z left frame.
 */
export function prepareHumanOrbitalTrim(
  head: IAutoMovieHumanHeadLane.IPrepared,
  originals: IAutoMovieHumanHeadComposer.IDefinition,
  detail: "reference" | "master" = "reference",
): IAutoMovieHumanEyelid.IOpenings {
  if (originals.base !== head.source || originals.sources.size === 0 ||
    originals.requestScope === "selected-tape-invariant")
    throw new Error("Orbital trims require the same person's closed head mass");
  const { part, plan } = head.source.closed().tape;
  if (originals.sources.get(head.face) !== part)
    throw new Error("Orbital host source differs from the calibrated head");
  const host = humanHeadTreeOf({
    massView: humanHeadTreeLeaf(part),
    parts: originals.parts
      .filter(({ part }) => part.name !== "orbit.left" && part.name !== "orbit.right")
      .map((feature) => ({
        feature, view: humanHeadTreeLeaf(feature.part),
        get loft() { return originals.loft(feature.part.name); },
      })),
  });
  const source = AutoMovieGeometryViewCurves.create(part);
  const fullness = new Map<IAutoMovieViewPart.IOutline, IAutoMovieViewOutline.IOutline>();
  const lids: IAutoMovieHumanEyelid.IColumns[] = [];
  const pitch: number = AutoMovieGeometrySolidTrim.DENSITY;
  const radius: number = humanEyeGlobeDimensions.radial +
    humanEyelidRule.clearance;
  const band: number = humanEyelidRule.band;
  let root: IAutoMovieConstructionNode = host.root;
  for (const eye of head.eyes) {
    const aperture = humanHeadEyeMargin(
      plan,
      HUMAN_HEAD_PRIOR_PRIOR.face,
      eye,
      plan[eye.side],
      eye.side === "left" ? 1 : -1,
    );
    // Keep each landmark and split the largest remaining gaps. Three
    // complete groups of four trim intervals bound the master pitch
    // before landmark subdivision. Posterior chords have a separate grid.
    const lid = humanEyelidColumns(
      aperture,
      eye,
      4 * pitch,
      detail === "master" ? 12 * pitch : undefined,
    );
    const centre = lid.globe.centre;
    const anchors = lid.columns.filter((_, i) => i % pitch === 0);
    const trim: IAutoMovieConstructionTrim = {
      type: "trim",
      name: lid.name,
      face: part.name,
      host: root,
      landmarks: [],
      guesses: [],
    };
    function hostPoint(s: IAutoMovieHumanEyelid.ISample, width: number) {
      const y: number = s.contact[1] + width * s.outward[1];
      const z: number = s.contact[2] + width * s.outward[2];
      const x: number = humanHeadMassPartFrontReading(
        part,
        y,
        z,
        source,
        fullness,
      ).forward;
      return { x, y, z };
    }
    const rim = anchors.map((s) => hostPoint(s, band));
    const expand: boolean = rim.some(({ x, y, z }) =>
      Math.hypot(x - centre[0], y - centre[1], z - centre[2]) < radius,
    );
    if (expand) {
      const angles = anchors.map((s, i): number => {
        const reach: number = lid.reaches[i * pitch]!;
        return Math.atan2(
          s.contact[1] + reach * s.outward[1] - centre[1],
          s.contact[2] + reach * s.outward[2] - centre[2],
        );
      });
      // Invert the sag of the largest projected chord. This supports the
      // input polygon. The evaluated spline and final triangles still need
      // their own independent checks against both anatomical surfaces.
      const turn: number = Math.max(...angles.map((angle, i) =>
        Math.acos(Math.cos(angles[(i + 1) % angles.length]! - angle)),
      ));
      const support: number = radius / Math.cos(turn / 2);
      for (const [i, s] of anchors.entries()) {
        const along: number = (s.contact[1] - centre[1]) * s.outward[1]
          + (s.contact[2] - centre[2]) * s.outward[2];
        const discriminant: number = support ** 2 - s.rho ** 2 + along ** 2;
        if (discriminant <= 0) continue;
        const exit: number = Math.sqrt(discriminant) - along;
        if (exit <= 0) continue;
        // Compact C2 majorant of max(band, exit). Match value, slope and
        // curvature at either end of the transition over one band width.
        const d: number = Math.max(0, band - Math.abs(exit - band));
        const width: number = Math.max(exit, band) +
          d * d * d / (6 *
          band ** 2);
        rim[i] = hostPoint(s, width);
      }
    } else {
      // Carry the moving lid over a recessed globe. At the canthi the
      // available host is bounded by the nasal seam. Project the remaining
      // outward reach onto the vertical axis and back onto the lid normal.
      for (const [i, s] of anchors.entries())
        rim[i] = hostPoint(s, band + (lid.reaches[i * pitch]! - band) * s.outward[1] ** 2);
    }
    for (const { x, y, z } of rim) {
      trim.landmarks.push({ x: x / 1000, y: y / 1000, z: z / 1000 });
      trim.guesses.push({
        station: y / 1000,
        phase: Math.atan2(z, x - part.axis.at(y).origin[0]),
      });
    }
    lids.push(lid);
    root = trim;
  }
  return {
    construction: { ...host, root },
    lids,
    face: part.name,
    height: plan.eye,
  };
}
