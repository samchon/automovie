import type {
  IAutoMovieEnvironmentCarrierLine,
  IAutoMovieEnvironmentCarrierSection,
  IAutoMovieEnvironmentEmitter,
  IAutoMovieEnvironmentPlace,
  IAutoMovieEnvironmentSpaceLink,
  IAutoMovieLight,
  IAutoMovieMotionSpatialPath,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartOpening,
  IAutoMoviePartPlacement,
  IAutoMoviePartSlot,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { scaleEnvironmentLight } from "../environment-runtime/scaleEnvironmentLight";
import { setOwnProperty } from "./setOwnProperty";

/**
 * Scale the space-local metric fields of one already-bound `IAutoMoviePartSpace`
 * (layout, placements, openings, ways, stations, links, and child placement frames/offsets)
 * by a positive finite uniform factor `scale`, composing `scale` onto contained part uses
 * while preserving angles, directions, unit quaternions, slopes, densities, counts, names,
 * keys, seeds and photometric intensities.
 */
export function scalePartSpacePayload(
  input: scalePartSpacePayload.IInput,
): scalePartSpacePayload.IOutput {
  const { space, scale } = input;
  if (scale === 1 || scale <= 0 || scale === Infinity) {
    return {
      layout: space.layout,
      places: space.places,
      openings: space.openings,
      ways: space.ways,
      stations: space.stations,
      links: space.links,
    };
  }
  const layout = space.layout !== undefined
    ? (scaleLayoutNode(space.layout, scale, undefined) as IAutoMoviePartSpace.Layout)
    : undefined;
  const places: readonly IAutoMoviePartPlacement[] = space.places.map((place) =>
    scalePlacement(place, scale),
  );
  const openings: readonly IAutoMoviePartOpening[] | undefined = space.openings
    ? space.openings.map((opening) => scaleOpening(opening, scale))
    : undefined;
  const ways = space.ways
    ? (space.ways.map((way) =>
        scaleWay(way as IAutoMoviePartSpace.IWay, scale),
      ) as IAutoMoviePartSpace["ways"])
    : undefined;
  const stations: readonly IAutoMoviePartSpace.IStation[] | undefined = space.stations
    ? space.stations.map((station) => scaleStation(station, scale))
    : undefined;
  const links: readonly IAutoMovieEnvironmentSpaceLink[] | undefined = space.links
    ? space.links.map((link) => scaleSpaceLink(link, scale))
    : undefined;
  return { layout, places, openings, ways, stations, links };
}

export namespace scalePartSpacePayload {
  export interface IInput {
    readonly space: IAutoMoviePartSpace;
    readonly scale: number;
  }

  export interface IOutput {
    readonly layout: IAutoMoviePartSpace["layout"];
    readonly places: readonly IAutoMoviePartPlacement[];
    readonly openings: IAutoMoviePartSpace["openings"];
    readonly ways: IAutoMoviePartSpace["ways"];
    readonly stations: IAutoMoviePartSpace["stations"];
    readonly links: IAutoMoviePartSpace["links"];
  }

  /** Scale one authored declared frame's translation `xyz` while preserving orientation. */
  export function frame(
    declared: IAutoMoviePartDeclaredFrame,
    scale: number,
  ): IAutoMoviePartDeclaredFrame {
    return scaleDeclaredFrame(declared, scale);
  }

  /** Scale one child placement specification's `offset` while preserving `on`, `by`, and `turn`. */
  export function place(
    spec: IAutoMovieEnvironmentPlace,
    scale: number,
  ): IAutoMovieEnvironmentPlace {
    return scaleEnvironmentPlace(spec, scale);
  }

  /** Scale one repeated child relation's parent-frame lengths/positions while preserving angles and counts. */
  export function repeatRelation(
    relation: IAutoMoviePartSpace.IChildRepeatRelation,
    scale: number,
  ): IAutoMoviePartSpace.IChildRepeatRelation {
    return scaleRepeatRelation(relation, scale);
  }
}

function isValidPositiveScale(value: number): boolean {
  return typeof value === "number" && value > 0 && value < Infinity;
}

function scaleVec3(v: IAutoMovieVector3, scale: number): IAutoMovieVector3 {
  return { x: v.x * scale, y: v.y * scale, z: v.z * scale };
}

function scaleVec2(v: IAutoMovieVector2, scale: number): IAutoMovieVector2 {
  return { x: v.x * scale, y: v.y * scale };
}

function scaleDeclaredFrame(
  declared: IAutoMoviePartDeclaredFrame,
  scale: number,
): IAutoMoviePartDeclaredFrame {
  if (scale === 1) return declared;
  const xyz = declared.xyz;
  if (!Array.isArray(xyz) || xyz.length !== 3) return declared;
  return {
    ...declared,
    xyz: [
      typeof xyz[0] === "number" ? xyz[0] * scale : xyz[0],
      typeof xyz[1] === "number" ? xyz[1] * scale : xyz[1],
      typeof xyz[2] === "number" ? xyz[2] * scale : xyz[2],
    ],
  };
}

function scaleEnvironmentPlace(
  spec: IAutoMovieEnvironmentPlace,
  scale: number,
): IAutoMovieEnvironmentPlace {
  if (scale === 1 || spec.offset === undefined) return spec;
  return {
    ...spec,
    offset: scaleVec3(spec.offset, scale),
  };
}

function scalePartUse(use: IAutoMoviePartUse, spaceScale: number): IAutoMoviePartUse {
  if (spaceScale === 1) return use;
  const nextCopies = use.copies
    ? use.copies.map((copy) =>
        copy.frame === undefined
          ? copy
          : {
              ...copy,
              frame: scaleDeclaredFrame(
                copy.frame as IAutoMoviePartDeclaredFrame,
                spaceScale,
              ),
            },
      )
    : undefined;
  // Preserve an authored invalid `use.scale` untouched so assembly reports the exact authored value.
  if (use.scale !== undefined && !isValidPositiveScale(use.scale)) {
    return nextCopies === undefined ? use : { ...use, copies: nextCopies };
  }
  const composedScale: number =
    use.scale === undefined ? spaceScale : spaceScale * use.scale;
  return {
    ...use,
    scale: composedScale,
    ...(nextCopies !== undefined && { copies: nextCopies }),
  };
}

function scalePlacement(
  placement: IAutoMoviePartPlacement,
  scale: number,
): IAutoMoviePartPlacement {
  const nextUse = scalePartUse(placement.use, scale);
  if (placement.atStop !== undefined) {
    const { atStop } = placement;
    return {
      ...placement,
      use: nextUse,
      atStop: typeof atStop.gap === "number"
        ? { ...atStop, gap: atStop.gap * scale }
        : atStop,
    };
  }
  const raw = placement as {
    readonly frame?: IAutoMoviePartDeclaredFrame;
    readonly along?: {
      readonly way: string;
      readonly rest: number;
      readonly site?: string;
    };
  };
  if (raw.frame !== undefined) {
    return {
      ...placement,
      frame: scaleDeclaredFrame(raw.frame, scale),
      use: nextUse,
    } as IAutoMoviePartPlacement;
  }
  if (raw.along !== undefined) {
    return {
      ...placement,
      along: {
        ...raw.along,
        rest: typeof raw.along.rest === "number" ? raw.along.rest * scale : raw.along.rest,
      },
      use: nextUse,
    } as IAutoMoviePartPlacement;
  }
  return {
    ...placement,
    use: nextUse,
  } as IAutoMoviePartPlacement;
}

function scaleOpening(
  opening: IAutoMoviePartOpening,
  scale: number,
): IAutoMoviePartOpening {
  if ("type" in opening.cut) {
    const { width, height, sill } = opening.cut;
    return {
      ...opening,
      use: scalePartUse(opening.use, scale),
      cut: {
        type: "rectangle",
        width: typeof width === "number" ? width * scale : width,
        height: typeof height === "number" ? height * scale : height,
        ...(sill !== undefined && { sill: typeof sill === "number" ? sill * scale : sill }),
      },
    };
  }
  const rawCut = opening.cut as readonly (readonly [number, number])[];
  const nextCut: readonly (readonly [number, number])[] = Array.isArray(rawCut)
    ? rawCut.map((pt) =>
        Array.isArray(pt) && pt.length === 2
          ? ([
              typeof pt[0] === "number" ? pt[0] * scale : pt[0],
              typeof pt[1] === "number" ? pt[1] * scale : pt[1],
            ] as const)
          : pt,
      )
    : rawCut;
  return {
    ...opening,
    cut: nextCut,
    use: scalePartUse(opening.use, scale),
  };
}

function scaleSpatialPath(
  path: IAutoMovieMotionSpatialPath,
  scale: number,
): IAutoMovieMotionSpatialPath {
  return {
    ...path,
    points: path.points.map((pt) => scaleVec3(pt, scale)),
    ...(path.deviation !== undefined && { deviation: path.deviation * scale }),
  };
}

function scaleCarrierWay(
  way: IAutoMovieMotionSpatialPath | IAutoMovieEnvironmentCarrierLine,
  scale: number,
): IAutoMovieMotionSpatialPath | IAutoMovieEnvironmentCarrierLine {
  if ("direction" in way) {
    return {
      ...way,
      ...(way.before !== undefined && { before: way.before * scale }),
      ...(way.after !== undefined && { after: way.after * scale }),
    };
  }
  return scaleSpatialPath(way, scale);
}

function scaleCarrierSection(
  section: IAutoMovieEnvironmentCarrierSection,
  scale: number,
): IAutoMovieEnvironmentCarrierSection {
  return {
    ...section,
    ...(section.outlines !== undefined && {
      outlines: section.outlines.map((ring) => ring.map((pt) => scaleVec2(pt, scale))),
    }),
    ...(section.pair !== undefined && {
      pair: {
        gauge: section.pair.gauge * scale,
        width: section.pair.width * scale,
        height: section.pair.height * scale,
      },
    }),
  } as IAutoMovieEnvironmentCarrierSection;
}

function scaleWay(
  way: IAutoMoviePartSpace.IWay,
  scale: number,
): IAutoMoviePartSpace.IWay {
  return {
    ...way,
    way: scaleCarrierWay(way.way, scale),
    ...(way.sections !== undefined && {
      sections: way.sections.map((section) => scaleCarrierSection(section, scale)),
    }),
    ...(way.stops !== undefined && {
      stops: way.stops.map((stop) => ({ ...stop, at: stop.at * scale })),
    }),
  };
}

function scaleStation(
  station: IAutoMoviePartSpace.IStation,
  scale: number,
): IAutoMoviePartSpace.IStation {
  return {
    ...station,
    ...(station.focus !== undefined && !Array.isArray(station.focus)
      ? { focus: scaleVec3(station.focus as IAutoMovieVector3, scale) }
      : {}),
    ...(station.approach !== undefined && { approach: scaleVec3(station.approach, scale) }),
    ...(station.use !== undefined && { use: scaleVec3(station.use, scale) }),
    ...(station.leave !== undefined && { leave: scaleVec3(station.leave, scale) }),
    ...(station.clearArea !== undefined && {
      clearArea: {
        width: station.clearArea.width * scale,
        depth: station.clearArea.depth * scale,
        height: station.clearArea.height * scale,
        ...(station.clearArea.offset !== undefined && {
          offset: scaleVec3(station.clearArea.offset, scale),
        }),
      },
    }),
  };
}

function scaleSpaceLink(
  link: IAutoMovieEnvironmentSpaceLink,
  scale: number,
): IAutoMovieEnvironmentSpaceLink {
  if (
    link.reach === undefined &&
    link.width === undefined &&
    link.height === undefined
  ) {
    return link;
  }
  return {
    ...link,
    ...(link.reach !== undefined && { reach: link.reach * scale }),
    ...(link.width !== undefined && { width: link.width * scale }),
    ...(link.height !== undefined && { height: link.height * scale }),
  };
}

function scaleRepeatRelation(
  relation: IAutoMoviePartSpace.IChildRepeatRelation,
  scale: number,
): IAutoMoviePartSpace.IChildRepeatRelation {
  if (scale === 1) return relation;
  switch (relation.type) {
    case "ring":
      return {
        ...relation,
        radius: relation.radius * scale,
        ...(relation.chord !== undefined && { chord: relation.chord * scale }),
        ...(relation.center !== undefined && { center: scaleVec3(relation.center, scale) }),
      };
    case "grid":
      return {
        ...relation,
        stepX: relation.stepX * scale,
        stepZ: relation.stepZ * scale,
        ...(relation.origin !== undefined && { origin: scaleVec3(relation.origin, scale) }),
      };
    case "path":
      return {
        ...relation,
        path: scaleSpatialPath(relation.path, scale),
        ...(relation.spacing !== undefined && { spacing: relation.spacing * scale }),
      };
    case "chain": {
      const scaleStep = (
        spec: IAutoMoviePartDeclaredFrame | IAutoMovieEnvironmentPlace,
      ): IAutoMoviePartDeclaredFrame | IAutoMovieEnvironmentPlace =>
        "xyz" in spec
          ? scaleDeclaredFrame(spec as IAutoMoviePartDeclaredFrame, scale)
          : scaleEnvironmentPlace(spec as IAutoMovieEnvironmentPlace, scale);
      return {
        ...relation,
        ...(relation.first !== undefined && { first: scaleStep(relation.first) }),
        step: scaleStep(relation.step),
      };
    }
  }
}

/**
 * Metric scalar/vector property keys inside `IAutoMovieEnvironmentDeclaration` layouts.
 * Dimensionless fields (slopes, angles, counts, densities, ratios, intensities, seeds,
 * unit vectors, quaternions) are excluded.
 */
const LAYOUT_METRE_KEYS: ReadonlySet<string> = new Set([
  "x",
  "y",
  "z",
  "minX",
  "maxX",
  "minZ",
  "maxZ",
  "width",
  "height",
  "depth",
  "length",
  "base",
  "sill",
  "radius",
  "chord",
  "going",
  "thickness",
  "wallThickness",
  "slabThickness",
  "headroom",
  "landing",
  "clearance",
  "margin",
  "gap",
  "minimumGap",
  "minimumWidth",
  "minimumRiser",
  "maximumRiser",
  "minimumGoing",
  "maximumGoing",
  "aisle",
  "apart",
  "offset",
  "spacing",
  "stepX",
  "stepZ",
  "before",
  "after",
  "rest",
  "at",
  "elevation",
  "amplitude",
  "wavelength",
  "mean",
  "originHeight",
  "tolerance",
  "openWidth",
  "portalReach",
  "cutDepth",
  "falloffWidth",
  "blendWidth",
  "reach",
  "deviation",
  "minimumViewingDistance",
  "sizeMeters",
  "trunk",
  "stature",
  "start",
  "end",
  "heights",
  "rises",
  "position",
  "origin",
  "center",
  "points",
  "vertices",
  "holes",
  "outline",
  "outlines",
  "section",
  "edge",
]);

/** Keys whose subtrees are unitless directions, quaternions, metadata, or opaque payloads. */
const LAYOUT_OPAQUE_KEYS: ReadonlySet<string> = new Set([
  "rotation",
  "turn",
  "xyzw",
  "direction",
  "normal",
  "up",
  "flow",
  "out",
  "tilt",
  "finish",
  "color",
  "location",
  "seed",
  "choices",
  "axes",
  "couplings",
  "controlLimits",
  "sights",
  "lightSets",
  "practical",
  "hollows",
  "when",
  "northBearingDeg",
  "heading",
  "facingDeg",
  "degrees",
  "angle",
  "stepAngle",
  "lean",
  "slopeX",
  "slopeZ",
  "risePerX",
  "risePerZ",
  "maximumSlope",
  "slopes",
  "values",
  "metallic",
  "fraction",
  "share",
  "weight",
  "variation",
  "density",
  "densityKgPerM3",
  "count",
  "columns",
  "cols",
  "segments",
  "octaves",
  "edgeIndex",
  "minimumCount",
  "maximumCount",
  "duration",
  "speedMetersPerSecond",
  "toward",
  "spread",
  "least",
  "most",
  "medium",
]);

function scaleLayoutNode(
  node: unknown,
  scale: number,
  inheritedMetre: boolean | undefined,
  literalLevels: number = 0,
): unknown {
  if (typeof node === "number") {
    return inheritedMetre === true ? node * scale : node;
  }
  if (node === null || typeof node !== "object") return node;
  if (ArrayBuffer.isView(node)) return node;
  if (Array.isArray(node)) {
    let out: unknown[] | undefined;
    for (let i: number = 0; i < node.length; ++i) {
      const item = node[i];
      const mapped = scaleLayoutNode(item, scale, inheritedMetre);
      if (out !== undefined) out[i] = mapped;
      else if (!Object.is(mapped, item)) {
        out = node.slice(0, i);
        out[i] = mapped;
      }
    }
    return out ?? node;
  }
  const record = node as Readonly<Record<string, unknown>>;
  if (literalLevels > 0) {
    // Names such as "part" and "seed" have no schema meaning inside a map.
    let out: Record<string, unknown> | undefined;
    const entries = Object.entries(record);
    for (let i: number = 0; i < entries.length; ++i) {
      const [key, value] = entries[i]!;
      const mapped = scaleLayoutNode(value, scale, undefined, literalLevels - 1);
      if (out !== undefined) setOwnProperty(out, key, mapped);
      else if (!Object.is(mapped, value)) {
        out = copyPrefix(entries, i);
        setOwnProperty(out, key, mapped);
      }
    }
    return out ?? node;
  }
  // Part uses embedded inside a layout (e.g., object/deck/opening fill/furnishing/car)
  // compose the enclosing space's scale onto `use.scale` once.
  if (
    "part" in record &&
    record.part !== null &&
    typeof record.part === "object" &&
    "type" in (record.part as Readonly<Record<string, unknown>>)
  ) {
    const use = scalePartUse(record as unknown as IAutoMoviePartUse, scale);
    // The receiver is measured in layout units, independent of the filling's own scale.
    const slot = use.slot;
    if (!slot || (!slot.demand?.maxSize && !slot.prior?.some(({ demand }) => demand.maxSize))) return use;
    const scaled = (demand: IAutoMoviePartSlot.IDemand): IAutoMoviePartSlot.IDemand => {
      const max = demand.maxSize;
      if (!max) return demand;
      return { ...demand, maxSize: {
        ...max,
        ...(typeof max.x === "number" && { x: max.x * scale }),
        ...(typeof max.y === "number" && { y: max.y * scale }),
        ...(typeof max.z === "number" && { z: max.z * scale }),
      } };
    };
    return { ...use, slot: {
      ...slot,
      ...(slot.prior && { prior: slot.prior.map((item) => ({ ...item, demand: scaled(item.demand) })) }),
      ...(slot.demand && { demand: scaled(slot.demand) }),
    } };
  }
  // Skip quaternions, compiler references, raw meshes and nested spaces.
  if (
    (typeof record.w === "number" &&
      typeof record.x === "number" &&
      typeof record.y === "number" &&
      typeof record.z === "number") ||
    (record.type === "reference" && typeof record.target === "string") ||
    (record.type === "mesh" && record.mesh !== undefined && typeof record.mesh === "object") ||
    record.type === "space"
  ) {
    return node;
  }
  // Light emitter content: delegate strictly to `scaleEnvironmentLight` so photometry stays exact.
  if (record.type === "light" && record.light !== undefined && typeof record.light === "object") {
    const emitter = record as unknown as IAutoMovieEnvironmentEmitter;
    const nextLight = scaleEnvironmentLight(
      emitter.light as IAutoMovieEnvironmentEmitter.IEmission<IAutoMovieLight>,
      scale,
    );
    return nextLight === emitter.light ? node : { ...emitter, light: nextLight };
  }
  // Supplied parts already inherit the space scale. Their instance factor stays dimensionless.
  const isSpecies: boolean = "trunk" in record && "model" in record;
  let out: Record<string, unknown> | undefined;
  const entries = Object.entries(record);
  for (let i: number = 0; i < entries.length; ++i) {
    const [key, value] = entries[i]!;
    if (isSpecies && (key === "trunks" || key === "heights") &&
      value && typeof value === "object" && "least" in value && "most" in value &&
      typeof value.least === "number" && typeof value.most === "number") {
      out ??= copyPrefix(entries, i);
      setOwnProperty(out, key, { ...value, least: value.least * scale, most: value.most * scale });
      continue;
    }
    if (LAYOUT_OPAQUE_KEYS.has(key)) {
      if (out !== undefined) setOwnProperty(out, key, value);
      continue;
    }
    // `roughness` (finish/noise), `rows` (relief grid count), and `cut`/`fill` (grade slopes)
    // are dimensionless when numeric, whereas `furnishing.rows`, `opening.fill`, and `enclosed.roughness`
    // are structured payloads containing metric fields or part uses.
    if (
      (key === "roughness" || key === "rows" || key === "cut" || key === "fill") &&
      typeof value === "number"
    ) {
      if (out !== undefined) setOwnProperty(out, key, value);
      continue;
    }
    // `wall` is a numeric thickness on carrier casings/doors, or a reference object on building openings.
    if (key === "wall" && typeof value === "number") {
      const mapped = value * scale;
      if (out !== undefined) setOwnProperty(out, key, mapped);
      else if (!Object.is(mapped, value)) {
        out = copyPrefix(entries, i);
        setOwnProperty(out, key, mapped);
      }
      continue;
    }
    // Rows select a group and then a piece. Outlines select only a station.
    let levels: number = 0;
    if (key === "overrides" || key === "anchors") levels = 1;
    else if (key === "byKey") {
      if (record.type === "outline") levels = 1;
      else if (Array.isArray(record.keys) && Array.isArray(record.pieces)) levels = 2;
    }
    if (levels && value !== null && typeof value === "object" && !Array.isArray(value)) {
      const mapped = scaleLayoutNode(value, scale, undefined, levels);
      if (out !== undefined) setOwnProperty(out, key, mapped);
      else if (!Object.is(mapped, value)) {
        out = copyPrefix(entries, i);
        setOwnProperty(out, key, mapped);
      }
      continue;
    }
    // `path` is a 3D point array on enclosed sweeps (metre), or a string tuple on references.
    let childMetre: boolean | undefined;
    if (key === "path") {
      childMetre = Array.isArray(value) && value.length > 0 && typeof value[0] === "object"
        ? true
        : undefined;
    } else if (key === "scale" && isSpecies && typeof value === "number") {
      childMetre = false;
    } else if (key === "from" || key === "to") {
      childMetre = value !== null && typeof value === "object" && !Array.isArray(value)
        ? true
        : undefined;
    } else if (LAYOUT_METRE_KEYS.has(key)) {
      childMetre = true;
    } else {
      childMetre = inheritedMetre;
    }
    const mapped = scaleLayoutNode(value, scale, childMetre);
    if (out !== undefined) setOwnProperty(out, key, mapped);
    else if (!Object.is(mapped, value)) {
      out = copyPrefix(entries, i);
      setOwnProperty(out, key, mapped);
    }
  }
  return out ?? node;
}

function copyPrefix(
  entries: readonly (readonly [string, unknown])[],
  count: number,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (let j: number = 0; j < count; ++j) {
    const [pk, pv] = entries[j]!;
    setOwnProperty(out, pk, pv);
  }
  return out;
}
