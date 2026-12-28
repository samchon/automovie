import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { HAT_BUILD } from "./HAT_BUILD";
import { HAT_COLORS } from "./HAT_COLORS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Declare a brimmed hat, baseball cap or knitted beanie standing on `y = 0`, front along `+Z`. */
export function declareHatPart(
  params: AutoMovieArchetypeHat.IPartParams,
  reference: typeof AutoMovieArchetypeHat.REFERENCE,
): IAutoMoviePartAssembly {
  const style: AutoMovieArchetypeHat.Style = params.style ?? "brimHat";
  if (style === "baseballCap") {
    return declareBaseballCapPart(
      params.style === "baseballCap" ? params : { ...params, style: "baseballCap" },
      reference.baseballCap,
    );
  }
  if (style === "beanie") {
    return declareBeaniePart(
      params.style === "beanie" ? params : { ...params, style: "beanie" },
      reference.beanie,
    );
  }
  return declareBrimHatPart(
    params.style === "brimHat" ? params : { ...params, style: "brimHat" },
    reference.brimHat,
  );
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
    params,
    [params.depth, params.width, params.build],
  );
  const build = { ...HAT_BUILD.brimHat, ...params.build };
  const color: string = params.colors?.hat ?? HAT_COLORS.brimHat.hat;
  const { headRound, brim, height, thickness } = size;

  const depth: Measure = params.depth ?? times(1 / Math.PI, headRound);
  const width: Measure = params.width ?? plus(depth, times(2, brim));
  const rim: Measure = times(0.5, width);
  const crown: Measure = times(0.5, depth);
  const inside: Measure = less(crown, thickness);
  const top: Measure = times(0.5 * build.taper, depth);
  const seat: Measure = less(height, thickness);
  const inset: Measure = less(rim, build.pinch);
  const lip: Measure = times(0.5, thickness);
  const round = (y: Measure, radius: Measure) => ({ y, radius, segments: 32 });

  return declareObjectPart({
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
        volume: product<string>(Math.PI, less(times(rim, rim), times(inside, inside)), thickness),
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
        volume: product<string>(2 * Math.PI, crown, thickness, less(seat, thickness)),
        color,
      },
      top: {
        shape: {
          type: "loft",
          outer: [round(seat, top), round(height, top)],
        },
        matter: "fabric",
        volume: product<string>(Math.PI, top, top, thickness),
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
  const pinched: AutoMovieArchetypeHat.IVisorStation = build.outline[build.pinch] ?? middle;
  const climb = (rise: number): Measure => times(build.arch * rise, visorLength);
  const edge = (reach: number): Measure => plus(rim, times(reach, visorLength));
  const stations = [
    ...build.outline.map((s) => ({ ...s, turn: -s.turn })).reverse(),
    middle,
    ...build.outline,
  ];
  const pointOn = (turnDeg: number, r: Measure, y: Measure) => {
    const rad: number = (turnDeg * Math.PI) / 180;
    return { x: times(Math.sin(rad), r), y, z: times(Math.cos(rad), r) };
  };

  const pinchAt = (turnDeg: number, reach: number, rise: number): IObjectPart.Point => {
    const rad: number = (turnDeg * Math.PI) / 180;
    const r: Measure = edge(reach);
    return [times(Math.sin(rad), r), plus(climb(rise), times(0.5, thickness)), times(Math.cos(rad), r)];
  };

  return declareObjectPart({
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
        volume: product<string>(2 * Math.PI, rim, thickness, wall),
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
        volume: product<string>(2 * Math.PI, rim, less(height, wall), thickness),
        color,
        at: [0, wall, 0],
      },
      visor: {
        shape: {
          type: "loft",
          outer: stations.map(({ turn, reach, rise }) => {
            const low: Measure = climb(rise);
            const high: Measure = plus(low, thickness);
            const tip: Measure = edge(reach);
            return [
              pointOn(turn, seam, low),
              pointOn(turn, tip, low),
              pointOn(turn, tip, high),
              pointOn(turn, seam, high),
            ];
          }),
        },
        matter: "fabric",
        volume: product<string>(Math.PI, 0.5, depth, visorLength, thickness),
        color,
      },
    },
    sites: {
      grip: {
        at: pinchAt(-pinched.turn, pinched.reach, pinched.rise),
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "span", length: thickness, radius: times(0.5, thickness) },
        matter: "fabric",
      },
      leftBrim: {
        at: pinchAt(pinched.turn, pinched.reach, pinched.rise),
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "span", length: thickness, radius: times(0.5, thickness) },
        matter: "fabric",
      },
      frontBrim: {
        at: pinchAt(0, middle.reach, middle.rise),
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "span", length: thickness, radius: times(0.5, thickness) },
        matter: "fabric",
      },
      ...seatSites(height, thickness, depth, inside, build.palm),
    },
  });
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

  return declareObjectPart({
    kg,
    pieces: {
      cuff: {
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
        volume: product<string>(2 * Math.PI, rim, less(rim, lining), cuffHeight),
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
        volume: product<string>(2 * Math.PI, dome, less(height, root), thickness),
        color,
        at: [0, root, 0],
        ...(params.knit !== undefined ? { yields: { type: "sheet", ...params.knit } } : {}),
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
