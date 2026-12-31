import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSkin } from "../../templates/mechanisms/AutoMovieArchetypeSkin";
import { STOCK_ROUGHNESS } from "../authored-measures/STOCK_ROUGHNESS";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { standingBodyGroup } from "../part-templates/standingBodyGroup";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { bearingPoint } from "../part-templates/bearingPoint";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { leaningFrame } from "../part-templates/leaningFrame";
import { roundRod } from "../part-templates/roundRod";
import { SHRUB_BANDS } from "../plant-geometry/SHRUB_BANDS";
import { SHRUB_COLORS } from "../plant-geometry/SHRUB_COLORS";
import { SHRUB_PROPORTIONS } from "../plant-geometry/SHRUB_PROPORTIONS";
import type { AutoMovieArchetypeShrub } from "../../models/nature/AutoMovieArchetypeShrub";

/**
 * Stems round the root, each on its own ground hinge with its sector of the crown.
 *
 * One web follows the stems across the boundaries of their physical sectors.
 */
export function declareShrubPart(
  input: AutoMovieArchetypeShrub.IPartParams = {},
): IAutoMoviePartAssembly {
  const { stems: stated, crownBase, stemFoot, stemHeart, stemRadius } = {
    ...SHRUB_PROPORTIONS,
    ...input.form,
  };
  const colors = { ...SHRUB_COLORS, ...input.colors };
  const height = input.height ?? bandMiddle(SHRUB_BANDS.height);
  const width = input.width ?? bandMiddle(SHRUB_BANDS.width);
  const across = scaled(0.5, width);
  const middle = scaled(0.5, sum(height, scaled(crownBase, height)));
  const half = scaled(0.5, difference(height, scaled(crownBase, height)));
  const foot = scaled(stemFoot, across);
  const run = difference(scaled(stemHeart, across), foot);
  const stem: IStandingBodies.Measure = {
    function: "sqrt",
    of: sum(
      { operator: "*", left: middle, right: middle },
      { operator: "*", left: run, right: run },
    ),
  };
  const lean: IStandingBodies.Measure = {
    function: "atan",
    of: quotient(run, middle),
  };
  // Half the turn that one stem's sector takes, degrees.
  const share: IStandingBodies.Measure = { operator: "/", left: 180, right: stated };

  const index = { dimension: "{stem}" } as const;
  const bearing = scaled<string>(sum<string>(scaled<string>(2, index), 1), share);
  const at = bearingPoint(bearing, foot, 0);
  const lobe = (point: IStandingBodies.Point, wide: number, tall: number): IStandingBodies.Solid => ({
    at: point, material: "plant", color: colors.crown, weight: { type: "drawing" },
    shape: {
      type: "ellipsoid", latitudes: 8, longitudes: 16,
      radii: { x: scaled(wide, across), y: scaled(tall, half), z: scaled(wide, across) },
    },
  });
  const name = "stem{stem}";
  const sector = standingBodyGroup({
    base: "ground",
    bodies: {
      ground: {},
      [name]: {
        solids: {
          top: lobe(bearingPoint(bearing, scaled(0.16, across),
            sum(middle, scaled(0.36, half))), 0.46, 0.64),
          stem: {
            shape: roundRod(stem, scaled(stemRadius, width)),
            at, turn: leaningFrame(bearing, lean),
            material: input.material ?? "wood", color: colors.stem,
            share: 1, drawing: ROUND_DRESSES.bar,
          },
          crown: {
            shape: {
              type: "ellipsoid", radii: { x: across, y: half, z: across }, latitudes: 6,
              ...(stated === 1 ? {} : {
                arc: {
                  from: difference(difference(90, bearing), share),
                  to: sum(difference(90, bearing), share),
                },
              }),
            },
            at: [0, middle, 0], material: "plant", color: colors.crown, opacity: 0, share: 2,
          },
        },
        ports: { "stem{stem}Heart": { at: bearingPoint(bearing, scaled(stemHeart, across), middle) } },
      },
    },
    joints: {
      [name]: {
        type: "hinge", parent: "ground", child: name, at,
        turn: PART_FRAMES.Y_TO_POS_X, range: [-90, 90],
      },
    },
  });
  const surface = AutoMovieArchetypeSkin.declare({
    outcome: "drawn",
    web: {
      parts: [], meridians: 4, roughness: STOCK_ROUGHNESS, smooth: true,
      material: "plant", color: colors.crown,
    },
  });
  // Four outer clusters each ride the sector that contains their cardinal bearing.
  const side = { dimension: "{side}" } as const;
  const owner = { function: "floor", of: quotient<"{side}">(scaled<"{side}">(side, stated), 4) } as const;
  const delta = difference<"{stem}" | "{side}">(owner, index);
  const clusters: IAutoMoviePartAssembly.IGroup = {
    index: "side",
    count: { name: "sides", value: 4, least: 1, reason: "A cluster faces each cardinal direction." },
    each: {
      groups: [{
        index: "cluster",
        count: { name: "cluster", value: 1, least: 1, reason: "Only the supporting sector carries this cluster." },
        enabled: { operator: ">", left: 1, right: scaled<"{stem}" | "{side}">(delta, delta) },
        atFirst: standingBodyGroup({
          base: name,
          bodies: {
            [name]: {
              solids: {
                "side{side}": lobe(bearingPoint(scaled<string>(90, side), scaled(0.44, across), middle), 0.56, 0.76),
              },
            },
          },
        }),
      }],
    },
  };
  return {
    ...declareStandingBodies({ base: "ground", bodies: { ground: {} } }),
    totalKg: input.massKg ?? bandMiddle(SHRUB_BANDS.mass),
    groups: [{
      index: "stem",
      count: { name: "stems", value: stated, least: 1, most: MOST_COPIES, reason: "A stem carries the crown." },
      atFirst: {
        ...(surface.contact === "none" ? { covers: { crown: surface.web } } : {}),
        ...(input.drawing && { childDrawings: { "stem{stem}/stem": input.drawing } }),
      },
      each: { ...sector, coverParts: { crown: ["stem{stem}/crown"] }, groups: [clusters] },
    }],
  };
}
