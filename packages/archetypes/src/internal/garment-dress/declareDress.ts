import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentSpan,
} from "@automovie/interface";

import type { AutoMovieArchetypeDress as Dress } from "../../models/garment/AutoMovieArchetypeDress";
import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import { GARMENT_QUARTERS } from "../garment-pattern/GARMENT_QUARTERS";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sectionArc } from "../garment-pattern/sectionArc";
import { sectionLimits } from "../garment-pattern/sectionLimits";
import { declareShirt } from "../garment-shirt/declareShirt";
import { shirtCollar } from "../garment-shirt/shirtCollar";
import { shirtStyle } from "../garment-shirt/shirtStyle";
import { wearSite } from "../garment-shirt/wearSite";
import type { ISkirtDraft } from "../garment-skirt/ISkirtDraft";
import type { ISkirtQuarter } from "../garment-skirt/ISkirtQuarter";
import { declareSkirt } from "../garment-skirt/declareSkirt";

type Quarter = (typeof GARMENT_QUARTERS)[number];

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
  params: Dress.IParams,
): IAutoMovieGarmentDeclaration {
  const { bodice, skirt, density, fabric, allowance, segments, spacing } = params;
  const closed: boolean = bodice.closed ?? true;
  const bodiceDraft: Shirt.IDraft = bodice.sleeveless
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
  // On a dress the bodice fronts meet edge-to-edge at the centre where they join the
  // continuous front panel of the skirt.
  const { lapped: _lapped, ...baseStyle } = shirtStyle(bodiceDraft);
  const topStyle = {
    ...baseStyle,
    name: "dress",
    attachedWaist: true as const,
    ...(bodice.collar === undefined ? {} : { neck: shirtCollar(bodiceDraft, bodice.collar, 0) }),
  };
  const top: IAutoMovieGarmentDeclaration = declareShirt(location, bodiceDraft, topStyle);

  const gather: number = skirt.gather ?? 1;
  const dartOf = (quarter: Quarter): Dress.IDart =>
    "centre" in skirt.dart ? skirt.dart : skirt.dart[quarter];
  const waistFigure: Readonly<Record<Quarter, string>> = {
    frontLeft: "left.hem.front",
    frontRight: "right.hem.front",
    backLeft: "left.hem.back",
    backRight: "right.hem.back",
  };
  const quarter = (name: Quarter): ISkirtQuarter => {
    const { centre, depth } = dartOf(name);
    const baseWaist: string = waistFigure[name];
    return {
      centre,
      depth,
      waist: gather === 1 ? baseWaist : { type: "product", values: [gather, baseWaist] },
      hip: { type: "sum", values: [sectionArc(skirt.hip, name), skirt.hipEase[name]] },
    };
  };
  const skirtDraft: ISkirtDraft = {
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
    allowances: { seam: allowance.seam, waist: allowance.seam, hem: allowance.hem },
    pockets: skirt.pockets,
    mouths: skirt.mouths,
    block: skirt.block,
    zip: skirt.zip,
    slider: skirt.slider,
  };
  const bottom: IAutoMovieGarmentDeclaration = declareSkirt(
    location,
    skirtDraft,
    [],
    [],
    { waistY: { at: 0, plus: { hemLevel: 1 } }, fabric: skirt.fabric },
  );

  const darted = (
    face: "front" | "back",
    side: "left" | "right",
    positive: boolean,
  ): IAutoMovieGarmentDeclaration.IPresence => ({
    figure: `${face}.${side}.intake`,
    positive,
  });
  const skirtSpan = (
    face: "front" | "back",
    side: "left" | "right",
    order: readonly ["in" | "out", "in" | "out"],
  ): readonly IAutoMovieGarmentSpan[] => [
    ...order.map(
      (part): IAutoMovieGarmentSpan => ({
        panel: face,
        edge: `waist.${side}.${part}`,
        from: 1,
        to: 0,
        when: darted(face, side, true),
      }),
    ),
    {
      panel: face,
      edge: `waist.${side}`,
      from: 1,
      to: 0,
      when: darted(face, side, false),
    },
  ];
  const spread = gather === 1 ? {} : ({ ease: "spread" } as const);
  const waistSeams: readonly IAutoMovieGarmentSeam[] = [
    {
      id: "waist.front.left",
      a: [
        { panel: "left.placket", edge: "waist", from: 0, to: 1 },
        { panel: "left.front", edge: "waist", from: 0, to: 1 },
      ],
      b: skirtSpan("front", "left", ["in", "out"]),
      ...spread,
    },
    {
      id: "waist.front.right",
      a: [
        { panel: "right.front", edge: "waist", from: 0, to: 1 },
        { panel: "right.placket", edge: "waist", from: 0, to: 1 },
      ],
      b: skirtSpan("front", "right", ["out", "in"]),
      ...spread,
    },
    {
      id: "waist.back.right",
      a: [{ panel: "right.back", edge: "waist", from: 0, to: 1 }],
      b: skirtSpan("back", "right", ["in", "out"]),
      ...spread,
    },
    {
      id: "waist.back.left",
      a: [{ panel: "left.back", edge: "waist", from: 0, to: 1 }],
      b: skirtSpan("back", "left", ["out", "in"]),
      ...spread,
    },
  ];

  const shared = (path: string): boolean =>
    path === "density" ||
    path === "segments" ||
    path === "spacing" ||
    path.startsWith("allowance");
  const bodicePath = (path: string): string => {
    if (shared(path)) return path;
    if (path === "hip" || path.startsWith("hip.")) return `bodice.waist${path.slice(3)}`;
    if (path === "hipEase" || path.startsWith("hipEase.")) return `bodice.waistEase${path.slice(7)}`;
    return `bodice.${path}`;
  };
  const singleDart: boolean = "centre" in skirt.dart;
  const skirtPath = (path: string): string => {
    const match = /^(frontLeft|frontRight|backLeft|backRight)\.(centre|depth|waist|hip)$/.exec(path);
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
    ...sectionLimits("skirt.hip", skirt.hip),
    ...garmentLimits("skirt.hipEase", skirt.hipEase, GARMENT_QUARTERS, {
      reason: "an ease is a finite length",
    }),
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

  return {
    type: "garment",
    location,
    id: "dress",
    name: "dress",
    density,
    fabric,
    spacing,
    figures: [...(top.figures ?? []), ...(bottom.figures ?? [])],
    unknowns: [...(top.unknowns ?? []), ...(bottom.unknowns ?? [])],
    solve: [...(top.solve ?? []), ...(bottom.solve ?? [])],
    pieces: [...top.pieces, ...bottom.pieces],
    seams: [...top.seams, ...bottom.seams, ...waistSeams],
    overlays: [...(top.overlays ?? []), ...(bottom.overlays ?? [])],
    folds: [...(top.folds ?? []), ...(bottom.folds ?? [])],
    closures: [...(top.closures ?? []), ...(bottom.closures ?? [])],
    finishes: [
      ...(top.finishes ?? []),
      ...(bottom.finishes ?? []),
      { opening: "hem", plies: topStyle.plies.hem },
    ],
    passages: top.passages,
    holds: [],
    sites: [
      wearSite(bodice.torso + skirt.length),
      ...(top.sites ?? []),
      ...(bottom.sites ?? []),
    ],
    solids: [...(top.solids ?? []), ...(bottom.solids ?? [])],
    limits: dressLimits,
  };
}
