import { HAT_REFERENCE } from "./HAT_REFERENCE";
import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeHat } from "../../../../templates/props/AutoMovieArchetypeHat";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ellipsePoints } from "../object-parts/ellipsePoints";
import { ownSizes } from "../object-parts/ownSizes";
import { placedPort } from "../object-parts/placedPort";
import { WORN_PROP_DRAW_BANDS } from "../wearable-geometry/WORN_PROP_DRAW_BANDS";
import { WORN_PROP_DRAW_UNITS } from "../wearable-geometry/WORN_PROP_DRAW_UNITS";
import type { WornPropDrawDimension } from "../wearable-geometry/WornPropDrawDimension";
import { HAT_BUILD } from "./HAT_BUILD";
import { HAT_COLORS } from "./HAT_COLORS";
import { HAT_STYLES } from "./HAT_STYLES";
import { visorPinch } from "./visorPinch";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Declare a brimmed hat, baseball cap or knitted beanie standing on `y = 0`, front along `+Z`. */
export function declareHatPart(
  params: AutoMovieArchetypeHat.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeHat.REFERENCE = HAT_REFERENCE;
  if (params.style === "baseballCap") {
    return declareBaseballCapPart(params, reference.baseballCap);
  }
  if (params.style === "beanie") {
    return declareBeaniePart(params, reference.beanie);
  }
  return declareBrimHatPart(params, reference.brimHat);
}

function seatSites(
  height: Measure,
  thickness: Measure,
  depth: Measure,
  opening: Measure,
  flat: number,
): Record<string, IObjectPart.ISite> {
  const palm: Measure = times(flat, depth);
  return {
    wear: {
      at: [0, less(height, thickness), 0],
      turn: OBJECT_TURNS.Y_TO_NEG_Y,
      surface: { type: "point" },
      matter: "fabric",
    },
    crownTop: {
      at: [0, height, 0],
      surface: { type: "rectangle", width: palm, depth: palm },
      matter: "fabric",
    },
    band: {
      at: [0, 0, 0],
      turn: OBJECT_TURNS.Y_TO_NEG_Y,
      surface: { type: "round", radius: opening },
      matter: "fabric",
    },
  };
}

function declareBrimHatPart(
  params: Extract<AutoMovieArchetypeHat.IPartParams, { style?: "brimHat" }>,
  reference: typeof AutoMovieArchetypeHat.REFERENCE.brimHat,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      headRound: reference.headRound!,
      brim: reference.brim!,
      height: reference.height,
      thickness: reference.thickness,
      mass: reference.mass,
    },
    { ...params, ...(params.kg === undefined && typeof params.mass === "number" ? { kg: params.mass } : {}) },
    [params.depth, params.width, params.build],
  );
  const build = { ...HAT_BUILD.brimHat, ...params.build };
  const color: string = params.colors?.hat ?? HAT_COLORS.brimHat.hat;
  const { headRound, brim, height, thickness } = size;

  const depth: Measure = params.depth ?? times(quotient<never>(1, Math.PI), headRound);
  const width: Measure = params.width ?? plus(depth, times(2, brim));
  const rim: Measure = times(0.5, width);
  const crown: Measure = times(0.5, depth);
  const inside: Measure = less(crown, thickness);
  const top: Measure = times(scaled<never>(0.5, build.taper), depth);
  const seat: Measure = less(height, thickness);
  const inset: Measure = less(rim, build.pinch);
  const lip: Measure = times(0.5, thickness);
  const round = (y: Measure, radius: Measure) => ({ y, radius, segments: 32 });

  const assembly = declareObjectPart({
    kg,
    pieces: {
      brim: {
        shape: {
          type: "loft",
          closed: true,
          outer: [round(0, rim), round(thickness, rim)],
          inner: [round(0, inside), round(thickness, inside)],
        },
        matter: "fabric",
        color,
      },
      crown: {
        shape: {
          type: "loft",
          closed: true,
          outer: [round(thickness, crown), round(seat, top)],
          inner: [round(thickness, inside), round(seat, less(top, thickness))],
        },
        matter: "fabric",
        color,
      },
      top: {
        shape: {
          type: "loft",
          outer: [round(seat, top), round(height, top)],
        },
        matter: "fabric",
        color,
      },
    },
    sites: {
      grip: {
        at: [times(-1, inset), lip, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "span", length: thickness, radius: lip },
        matter: "fabric",
      },
      leftBrim: {
        at: [inset, lip, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "span", length: thickness, radius: lip },
        matter: "fabric",
      },
      frontBrim: {
        at: [0, lip, inset],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "span", length: thickness, radius: lip },
        matter: "fabric",
      },
      ...seatSites(height, thickness, depth, inside, build.taper),
    },
  });
  const fixed: Partial<Record<WornPropDrawDimension, number>> = {};
  for (const [key, value] of Object.entries(params)) {
    if (key in WORN_PROP_DRAW_UNITS && typeof value === "number") {
      fixed[key as WornPropDrawDimension] = value;
    }
  }
  const hasNumericHead = typeof params.headRound === "number" || typeof params.depth === "number";
  const hasNumericBrim = typeof params.brim === "number" || typeof params.width === "number";
  const hasNumericHeight = typeof params.height === "number" && typeof params.thickness === "number";
  const byBrim = params.width === undefined && (params.brim !== undefined || params.sizes === "published");
  const across = (factor: IAutoMovieModelDeclaration.IExpression<never>): Partial<Record<WornPropDrawDimension, IAutoMovieModelDeclaration.IExpression<never>>> =>
    typeof params.depth === "number" && typeof params.headRound !== "number"
      ? { depth: factor }
      : { headRound: scaled<never>(factor, quotient<never>(1, Math.PI)) };
  const bands = params.sizes === "published" ? WORN_PROP_DRAW_BANDS.hat : {};
  const constraints: IAutoMovieModelConstraint<WornPropDrawDimension>[] = [];
  if (params.sizes === "published") {
    if (typeof params.depth === "number" && typeof params.headRound !== "number" && bands.headRound && !("value" in bands.headRound)) {
      constraints.push({
        terms: { depth: Math.PI },
        ...(typeof bands.headRound.minimum === "number" ? { minimum: bands.headRound.minimum } : {}),
        ...(typeof bands.headRound.maximum === "number" ? { maximum: bands.headRound.maximum } : {}),
        reason: bands.headRound.source,
      });
    }
    if (!byBrim && hasNumericBrim && hasNumericHead && bands.brim && !("value" in bands.brim)) {
      constraints.push({
        terms: { width: 0.5, ...across(-0.5) },
        ...(typeof bands.brim.minimum === "number" ? { minimum: bands.brim.minimum } : {}),
        ...(typeof bands.brim.maximum === "number" ? { maximum: bands.brim.maximum } : {}),
        reason: bands.brim.source,
      });
    }
  }
  if (hasNumericBrim && (byBrim || hasNumericHead)) {
    constraints.push({
      terms: byBrim ? { brim: 2 } : { width: 1, ...across(-1) },
      minimum: scaled<never>(2, build.pinch),
      reason: "Leave a pinch on each side of the brim.",
    });
  }
  if (hasNumericHeight) {
    constraints.push({
      terms: { height: 1, thickness: -2 },
      minimum: 0,
      reason: "The crown wall lies between brim and top.",
    });
  }
  if (hasNumericHead && typeof params.thickness === "number") {
    constraints.push({
      terms: { ...across({ operator: "min", left: 1, right: build.taper }), thickness: -2 },
      minimum: 0,
      reason: "The crown wall leaves room for a head.",
    });
  }
  const ownKeys: readonly WornPropDrawDimension[] = [
    "width", "depth", "height", "headRound", "brim", "thickness", "mass",
  ];
  const lackingLimits: Partial<Record<WornPropDrawDimension, IAutoMovieModelLimit<WornPropDrawDimension>>> = {};
  for (const key of Object.keys(WORN_PROP_DRAW_UNITS) as WornPropDrawDimension[]) {
    if (!ownKeys.includes(key)) {
      lackingLimits[key] = AutoMovieArchetypeDraw.limitRange<WornPropDrawDimension>(
        WORN_PROP_DRAW_UNITS[key],
        0,
        null,
        "A brimHat has no such size.",
        { open: "minimum", required: true },
      );
    }
  }
  const styleChoice = {
    value: "brimHat",
    options: Object.fromEntries(
      HAT_STYLES.map((name) => [name, name === "brimHat" ? {} : { limits: lackingLimits }]),
    ),
  };
  return {
    ...assembly,
    draw: AutoMovieArchetypeDraw.draw({
      family: "hat",
      units: WORN_PROP_DRAW_UNITS,
      fixed,
      bands,
      choices: { style: styleChoice },
      constraints,
    }),
  };
}

function declareBaseballCapPart(
  params: Extract<AutoMovieArchetypeHat.IPartParams, { style: "baseballCap" }>,
  reference: typeof AutoMovieArchetypeHat.REFERENCE.baseballCap,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      depth: reference.depth,
      height: reference.height,
      thickness: reference.thickness,
      visorLength: reference.visorLength,
      mass: reference.mass,
    },
    params,
    [params.build],
  );
  const build = { ...HAT_BUILD.baseballCap, ...params.build };
  const color: string = params.colors?.hat ?? HAT_COLORS.baseballCap.hat;
  const { depth, height, thickness, visorLength } = size;

  const rim: Measure = times(0.5, depth);
  const inside: Measure = less(rim, thickness);
  const wall: Measure = times(build.side, height);
  const seam: Measure = less(rim, times(0.5, thickness));
  const middle: AutoMovieArchetypeHat.IVisorStation = { turn: 0, reach: 1, rise: 1 };
  const climb = (rise: number): Measure => times(scaled<never>(build.arch, rise), visorLength);
  const edge = (reach: number): Measure => plus(rim, times(reach, visorLength));
  const stations = [
    ...build.outline.map((s) => ({ ...s, turn: times(-1, s.turn) })).reverse(),
    middle,
    ...build.outline,
  ];
  const cap = ellipsePoints("capVisor");
  const profiles = stations.map(({ turn, reach, rise }, index) => {
    const low = climb(rise);
    const high = plus(low, thickness);
    const tip = edge(reach);
    const root = cap.at(`root${index}`, seam, seam, turn);
    const outer = cap.at(`tip${index}`, tip, tip, turn);
    return {
      outline: [
        { x: root.y, y: low, z: root.x },
        { x: outer.y, y: low, z: outer.x },
        { x: outer.y, y: high, z: outer.x },
        { x: root.y, y: high, z: root.x },
      ],
      grip: [outer.y, plus(low, times(0.5, thickness)), outer.x] as const,
    };
  });
  const center = build.outline.length;
  const pinches = build.outline.map((_, index): IObjectPart.IGroupBody => ({
    sites: {
      grip: {
        at: profiles[center - 1 - index]!.grip,
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "span", length: thickness, radius: times(0.5, thickness) },
        matter: "fabric",
      },
      leftBrim: {
        at: profiles[center + 1 + index]!.grip,
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "span", length: thickness, radius: times(0.5, thickness) },
        matter: "fabric",
      },
    },
  }));

  const hat = declareObjectPart({
    kg,
    pieces: {
      side: {
        shape: {
          type: "loft",
          closed: true,
          outer: [
            { y: 0, radius: rim },
            { y: wall, radius: rim },
          ],
          inner: [
            { y: 0, radius: inside },
            { y: wall, radius: inside },
          ],
        },
        matter: "fabric",
        color,
      },
      crown: {
        shape: {
          type: "dome",
          radii: { x: rim, y: less(height, wall), z: rim },
          wall: thickness,
          latitude: { from: 0, to: 90 },
        },
        matter: "fabric",
        color,
        at: [0, wall, 0],
      },
      visor: {
        shape: {
          type: "loft",
          outer: profiles.map(({ outline }) => outline),
        },
        matter: "fabric",
        color,
      },
    },
    groups: [visorPinch(build.pinch, pinches)],
    sites: {
      frontBrim: {
        at: profiles[center]!.grip,
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "span", length: thickness, radius: times(0.5, thickness) },
        matter: "fabric",
      },
      ...seatSites(height, thickness, depth, inside, build.palm),
    },
  });
  return cap.bind(hat);
}

function declareBeaniePart(
  params: Extract<AutoMovieArchetypeHat.IPartParams, { style: "beanie" }>,
  reference: typeof AutoMovieArchetypeHat.REFERENCE.beanie,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      depth: reference.depth,
      height: reference.height,
      thickness: reference.thickness,
      cuffHeight: reference.cuffHeight,
      mass: reference.mass,
    },
    params,
    [params.build],
  );
  const build = { ...HAT_BUILD.beanie, ...params.build };
  const color: string = params.colors?.hat ?? HAT_COLORS.beanie.hat;
  const { depth, height, thickness, cuffHeight } = size;

  const rim: Measure = times(0.5, depth);
  const dome: Measure = less(rim, thickness);
  const inside: Measure = less(dome, thickness);
  const layers: Measure = times(2, thickness);
  const lip: Measure = times(build.lip, cuffHeight);
  const limp: boolean = params.knit !== undefined;
  const lining: Measure = limp ? dome : inside;
  const root: Measure = limp ? 0 : cuffHeight;
  const seat: Measure = less(height, thickness);

  return declareObjectPart({
    kg,
    pieces: {
      cuff: {
        ...(limp ? { from: AutoMovieArchetypePart.ref("crown", "cuff") } : {}),
        shape: {
          type: "loft",
          closed: true,
          outer: [
            { y: 0, radius: rim },
            { y: cuffHeight, radius: rim },
          ],
          inner: [
            { y: 0, radius: lining },
            { y: cuffHeight, radius: lining },
          ],
        },
        matter: "fabric",
        color,
      },
      crown: {
        shape: {
          type: "dome",
          radii: { x: dome, y: less(height, root), z: dome },
          wall: thickness,
          latitude: { from: 0, to: 90 },
        },
        matter: "fabric",
        color,
        ...(params.knit !== undefined
          ? {
              at: [0, seat, 0],
              mount: [0, seat, 0],
              ports: { cuff: placedPort({ at: [0, 0, 0] }) },
              yields: { type: "sheet", along: "y", ...params.knit },
            }
          : { at: [0, root, 0] }),
      },
    },
    sites: {
      grip: {
        at: [times(-1, dome), lip, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "span", length: layers, radius: thickness },
        matter: "fabric",
      },
      leftBrim: {
        at: [dome, lip, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "span", length: layers, radius: thickness },
        matter: "fabric",
      },
      frontBrim: {
        at: [0, lip, dome],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "span", length: layers, radius: thickness },
        matter: "fabric",
      },
      ...seatSites(height, thickness, depth, inside, build.palm),
    },
  });
}
