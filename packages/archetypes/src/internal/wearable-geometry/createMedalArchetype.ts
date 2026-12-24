import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMedal } from "../../models/props/equipment/AutoMovieArchetypeMedal";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { MEDAL_BANDS } from "./MEDAL_BANDS";
import { MEDAL_REFERENCE } from "./MEDAL_REFERENCE";
import { MEDAL_UNITS } from "./MEDAL_UNITS";

type Dimension = AutoMovieArchetypeMedal.Dimension;

/** The straight pieces round the closed loop of ribbon. */
const PIECES: number = 32;

/** A round medal on a closed loop of ribbon whose top is the origin. */
export function createMedalArchetype(
  { location, id, sheet, ...stated }: AutoMovieArchetypeMedal.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeMedal.Affordance, Dimension> {
  const ribbon = quantity<Dimension>("ribbon");
  const ribbonWidth = quantity<Dimension>("ribbonWidth");
  const ribbonThickness = quantity<Dimension>("ribbonThickness");
  const slack = quantity<Dimension>("slack");
  const thickness = quantity<Dimension>("thickness");
  const radius = scaled<Dimension>(0.5, quantity<Dimension>("diameter"));
  const foot = scaled<Dimension>(-1, ribbon);
  // The loop lies on its side: its own X stands up and its Y runs across.
  const outer = {
    x: scaled<Dimension>(0.5, ribbon),
    z: sum<Dimension>(scaled<Dimension>(0.5, slack), ribbonThickness),
  };
  const inner = {
    x: difference<Dimension>(outer.x, ribbonThickness),
    z: scaled<Dimension>(0.5, slack),
  };
  const middle = difference<Dimension>(foot, radius);
  return {
    type: "model",
    location,
    id: id ?? "medal",
    name: "medal",
    draw: withReference<Dimension>(
      {
        family: "medal",
        units: MEDAL_UNITS,
        seed,
        fixed: stated,
        ...statedOrPublished<Dimension>(MEDAL_BANDS, MEDAL_UNITS, stated),
        constraints: [
          {
            terms: { ribbon: 0.5, ribbonThickness: -1, holdHeight: -1 },
            minimum: 0,
            reason: "The pinch lies on the lower half of the loop.",
          },
        ],
      },
      MEDAL_REFERENCE,
    ),
    parts: [
      {
        id: "ribbon",
        shape: {
          type: "loft",
          closed: true,
          outer: [
            { y: 0, radius: outer, segments: PIECES },
            { y: ribbonWidth, radius: outer, segments: PIECES },
          ],
          inner: [
            { y: 0, radius: inner, segments: PIECES },
            { y: ribbonWidth, radius: inner, segments: PIECES },
          ],
        },
        color: "#1f4fa3",
        density: MATERIAL_DENSITIES.polyester,
        // The loop is fast at the disc's ring alone, so it opens over a head.
        ...sheetOf(sheet, "x", ["seam"]),
      },
      {
        id: "disc",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { y: middle, z: scaled<Dimension>(-0.5, thickness) } },
          to: { part: null, offset: { y: middle, z: scaled<Dimension>(0.5, thickness) } },
        },
        color: "#c9a227",
        density: MATERIAL_DENSITIES.steel,
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { x: scaled<Dimension>(0.5, ribbonWidth), y: scaled<Dimension>(0.5, foot) },
          turn: { z: 90 },
        },
        child: { part: "ribbon" },
      },
    ],
    sites: touching([
      {
        id: "hold",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: sum<Dimension>(foot, quantity<Dimension>("holdHeight")) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "lateral",
        aperture: scaled<Dimension>(2, outer.z),
      },
      {
        id: "wear",
        kind: "socket",
        at: {
          part: "disc",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      {
        id: "nape",
        kind: "socket",
        at: {
          part: null,
          offset: { y: scaled<Dimension>(-1, ribbonThickness) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "seam",
        kind: "socket",
        at: {
          part: null,
          offset: { y: foot },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
