import type { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import { AutoMovieArchetypeGarmentDraft } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import { GARMENT_QUARTERS } from "../garment-pattern/GARMENT_QUARTERS";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeDress } from "../../../../../templates/garments/AutoMovieArchetypeDress";
import { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { AutoMovieArchetypeSkirt } from "../../../../../templates/garments/AutoMovieArchetypeSkirt";
import { sectionArc } from "../garment-pattern/sectionArc";
import { sectionLimits } from "../garment-pattern/sectionLimits";
import { shirtHemPlies } from "../garment-shirt/shirtHemPlies";

type Quarter = keyof AutoMovieArchetypeShirt.IQuarters;

const QUARTER = {
  frontLeft: ["front", "left"],
  frontRight: ["front", "right"],
  backLeft: ["back", "left"],
  backRight: ["back", "right"],
} as const;

/**
 * A dress: the shirt torso (closed or buttoned, sleeved or sleeveless) sewn at its
 * waist to the skirt below.
 *
 * The skirt's quarter waist arcs follow the bodice's waist widths directly (scaled by
 * `gather` for a gathered waist), and four waist seams join each quarter of the bodice
 * to its skirt quarter. A support places the dress by the midpoint between its shoulder tips.
 */
export function declareDress(
  location: IAutoMovieCompilerLocation | undefined,
  params: AutoMovieArchetypeDress.IParams,
): IAutoMovieGarmentDeclaration {
  const { bodice, skirt, density, fabric, allowance, segments, spacing } = params;
  const closed: boolean = bodice.closed ?? true;
  const bodiceDraft: AutoMovieArchetypeShirt.IDraft = bodice.sleeveless
    ? {
        ...bodice,
        sleeveless: true,
        closed,
        hip: bodice.waist,
        hipEase: bodice.waistEase,
        allowance,
        density,
        fabric,
        segments,
        spacing,
      }
    : closed
      ? {
          ...bodice,
          sleeveless: false,
          closed: true,
          hip: bodice.waist,
          hipEase: bodice.waistEase,
          allowance: { ...allowance, cuff: allowance.cuff ?? allowance.seam },
          density,
          fabric,
          segments,
          spacing,
        }
      : {
          ...bodice,
          sleeveless: false,
          closed: false,
          stations: bodice.stations ?? [],
          hip: bodice.waist,
          hipEase: bodice.waistEase,
          allowance: { ...allowance, cuff: allowance.cuff ?? allowance.seam },
          density,
          fabric,
          segments,
          spacing,
        };
  const top: AutoMovieArchetypeGarmentPiece.IBlock = AutoMovieArchetypeShirt.block(bodiceDraft, { attachedWaist: true });
  const gather: number = skirt.gather ?? 1;
  const dartOf = (quarter: Quarter): AutoMovieArchetypeDress.IDart =>
    "centre" in skirt.dart ? skirt.dart : skirt.dart[quarter];
  const quarter = (name: Quarter): AutoMovieArchetypeSkirt.IBlockQuarter => {
    const { centre, depth } = dartOf(name);
    const [face, side] = QUARTER[name];
    const baseWaist: string = `${side}.hem.${face}`;
    return {
      centre,
      depth,
      waist: gather === 1
        ? baseWaist
        : { type: "product", values: [gather, baseWaist] },
      hip: {
        type: "sum",
        values: [sectionArc(skirt.hip, name), skirt.hipEase[name]],
      },
    };
  };
  const skirtDraft: AutoMovieArchetypeSkirt.IBlockDraft = {
    frontLeft: quarter("frontLeft"),
    frontRight: quarter("frontRight"),
    backLeft: quarter("backLeft"),
    backRight: quarter("backRight"),
    length: skirt.length,
    hipDrop: skirt.hipDrop,
    inclination: skirt.inclination,
    flare: skirt.flare,
    lowAngle: skirt.lowAngle ?? 0,
    density,
    fabric,
    segments,
    spacing,
    allowances: {
      seam: allowance.seam,
      waist: allowance.seam,
      hem: allowance.hem,
    },
    pockets: skirt.pockets,
    mouths: skirt.mouths,
    block: skirt.block,
    zip: skirt.zip,
    slider: skirt.slider,
  };
  const bottom: AutoMovieArchetypeGarmentPiece.IBlock = AutoMovieArchetypeSkirt.block(skirtDraft, {
    attachedWaist: true,
    waistY: { at: 0, plus: { hemLevel: 1 } },
    fabric: skirt.fabric,
  });
  const joins: AutoMovieArchetypeGarmentPiece.IPart[] = GARMENT_QUARTERS.map((name) => {
    const [face, side] = QUARTER[name];
    const port: string = `waist.${name}`;
    return AutoMovieArchetypeGarmentSeam.join({
      id: `waist.${face}.${side}`,
      a: top.ports[port]!,
      b: bottom.ports[port]!,
      ...(gather === 1 ? {} : { ease: "spread" }),
    });
  });

  const shared = (path: string): boolean =>
    path === "density" ||
    path === "segments" ||
    path === "spacing" ||
    path.startsWith("allowance");
  const bodicePath = (path: string): string => {
    if (shared(path)) return path;
    if (path === "hip" || path.startsWith("hip."))
      return `bodice.waist${path.slice(3)}`;
    if (path === "hipEase" || path.startsWith("hipEase."))
      return `bodice.waistEase${path.slice(7)}`;
    return `bodice.${path}`;
  };
  const singleDart: boolean = "centre" in skirt.dart;
  const skirtPath = (path: string): string => {
    const match = /^(frontLeft|frontRight|backLeft|backRight)\.(centre|depth|waist|hip)$/.exec(
      path,
    );
    if (match) {
      const [, q, field] = match;
      if (field === "centre" || field === "depth")
        return singleDart ? `skirt.dart.${field}` : `skirt.dart.${q}.${field}`;
      if (field === "hip") return `skirt.hipEase.${q}`;
      return `bodice.waistEase.${q}`;
    }
    return `skirt.${path}`;
  };
  const dressLimits: IAutoMovieGarmentLimit[] = [
    ...(top.limits ?? []).map((limit) => ({ ...limit, path: bodicePath(limit.path) })),
    ...(bottom.limits ?? [])
      .filter(({ path }) => !shared(path) && !path.startsWith("allowances"))
      .map((limit) => ({ ...limit, path: skirtPath(limit.path) })),
    ...(top.limits?.some(({ path }) => path === "allowance.hem") ? [] : [{
      path: "allowance.hem", value: allowance.hem, minimum: 0, reason: "the skirt hem lies outside the stitch line",
    }]),
    ...sectionLimits("skirt.hip", skirt.hip),
    ...(skirt.gather === undefined
      ? []
      : [
          {
            path: "skirt.gather",
            value: skirt.gather,
            minimum: 1,
            reason: "a gathered skirt waist is at least as wide as the bodice",
          },
        ]),
  ];

  return AutoMovieArchetypeGarmentDraft.draft(location, {
    id: "dress",
    density,
    fabric,
    spacing,
    parts: [
      {
        figures: [{ id: "dressLength", value: { type: "sum", values: [bodice.torso, skirt.length] } }],
        sites: [{
          type: "socket",
          id: "wear",
          depth: { at: 0, plus: { dressLength: 1 } },
          at: { type: "opening", opening: "hem" },
        }],
      },
      { ...top, limits: [] },
      { ...bottom, limits: [] },
      ...joins,
    ],
    finishes: [{ opening: "hem", plies: shirtHemPlies(bodiceDraft) }],
    limits: dressLimits,
  });
}
