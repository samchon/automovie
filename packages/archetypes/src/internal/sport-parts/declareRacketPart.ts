import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawingFinish,
  IAutoMovieModelOutlinePoint,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { MEASURE } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { ellipsePoint } from "../object-parts/ellipsePoint";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { passedOn } from "../part-templates/mechanism/passedOn";
import { RACKET_BANDS } from "../racquet-geometry/RACKET_BANDS";
import { RACKET_BUILDS } from "../racquet-geometry/RACKET_BUILDS";
import { RACKET_MODELS } from "../racquet-geometry/RACKET_MODELS";
import { RACKET_REFERENCE } from "../racquet-geometry/RACKET_REFERENCE";
import { RACKET_SPORTS } from "../racquet-geometry/RACKET_SPORTS";
import { RACKET_THROATS } from "../racquet-geometry/RACKET_THROATS";
import { RACQUET_COLORS } from "../racquet-geometry/RACQUET_COLORS";
import { RACQUET_DRESSES } from "../racquet-geometry/RACQUET_DRESSES";
import { racketStrings } from "../racquet-geometry/racketStrings";
import { dressOf } from "./dressOf";
import { roundGrip } from "./roundGrip";

type Measure = IStandingBodies.Measure;
type Outline = IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string>[];

const SEGMENTS: number = 32;
const PADEL_SEGMENTS: number = 20;

const HEAD_EDGES: Readonly<
  Record<AutoMovieArchetypeRacket.Build, IAutoMovieModelDrawingFinish.IEdge["stations"]>
> = {
  strung: [
    [0, 0.5], [0.12, 0.2], [0.3, 0.02], [0.42, 0], [0.45, 0.08],
    [0.55, 0.08], [0.58, 0], [0.7, 0.02], [0.88, 0.2], [1, 0.5],
  ],
  blade: [[0, 0.12], [0.12, 0], [0.88, 0], [1, 0.12]],
  core: [[0, 0.3], [0.05, 0.14], [0.14, 0.04], [0.26, 0], [0.74, 0], [0.86, 0.04], [0.95, 0.14], [1, 0.3]],
};

/** Default figures per kind when neither model nor author specifies them. */
const FALLBACK: Readonly<
  Record<AutoMovieArchetypeRacket.Kind, {
    readonly length: number;
    readonly headWidth: number;
    readonly headLength: number;
    readonly handleLength: number;
    readonly gripDiameter: number;
    readonly thickness: number;
    readonly mass: number;
    readonly neckRadius: number;
    readonly rimWidth: number;
  }>
> = {
  tennis: {
    length: 0.6858, headWidth: 0.254, headLength: 0.343, handleLength: 0.185,
    gripDiameter: 0.035, thickness: 0.024, mass: 0.3, neckRadius: 0.009, rimWidth: 0.011,
  },
  badminton: {
    length: 0.675, headWidth: 0.20, headLength: 0.24, handleLength: 0.2,
    gripDiameter: 0.027, thickness: 0.008, mass: 0.088, neckRadius: 0.004, rimWidth: 0.01,
  },
  squash: {
    length: 0.68, headWidth: 0.205, headLength: 0.265, handleLength: 0.19,
    gripDiameter: 0.032, thickness: 0.02, mass: 0.165, neckRadius: 0.01, rimWidth: 0.011,
  },
  tableTennis: {
    length: 0.257, headWidth: 0.15, headLength: 0.157, handleLength: 0.1,
    gripDiameter: 0.026, thickness: 0.012, mass: 0.18, neckRadius: 0.013, rimWidth: 0.01,
  },
  padel: {
    length: 0.455, headWidth: 0.215, headLength: 0.265, handleLength: 0.15,
    gripDiameter: 0.032, thickness: 0.038, mass: 0.365, neckRadius: 0.019, rimWidth: 0.015,
  },
};

/**
 * A tennis, badminton, squash or padel racket, or a table tennis bat, standing along `+Y` from
 * the butt of its handle at `base` with its hitting face toward `+Z`.
 */
export function declareRacketPart(
  input: AutoMovieArchetypeRacket.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeRacket.Kind = input.kind ?? "tennis";
  const sport = RACKET_SPORTS[kind];
  const build: AutoMovieArchetypeRacket.Build = input.build ?? sport.build;
  const built = RACKET_BUILDS[build];
  const throat: AutoMovieArchetypeRacket.Throat | undefined =
    built.throat === undefined ? undefined : (input.throat ?? sport.throat ?? built.throat);
  const joined = throat === undefined ? undefined : RACKET_THROATS[throat];
  const fb = FALLBACK[kind];
  const model = RACKET_MODELS[kind];
  const ref = { ...joined?.reference, ...built.reference, ...RACKET_REFERENCE[kind], ...model };
  const bands = RACKET_BANDS[kind];

  const handleLength: Measure = input.handleLength ?? fb.handleLength;
  const headWidth: Measure = input.headWidth ?? ref.headWidth ?? fb.headWidth;
  const headLength: Measure = input.headLength ?? ref.headLength ?? fb.headLength;
  const length: Measure =
    input.length ??
    (build === "blade" ? MEASURE.plus(headLength, handleLength) : (ref.length ?? fb.length));
  const thickness: Measure = input.thickness ?? fb.thickness;
  const gripDiameter: Measure =
    input.gripDiameter ??
    (input.gripCircumference !== undefined
      ? MEASURE.over(input.gripCircumference, Math.PI)
      : bands.gripCircumference !== undefined && "minimum" in bands.gripCircumference
        ? MEASURE.over(bandMiddle(bands.gripCircumference), Math.PI)
        : (ref.gripDiameter ?? fb.gripDiameter));
  const rimWidth: Measure = input.rimWidth ?? ref.rimWidth ?? fb.rimWidth;
  const neckRadius: Measure =
    input.neckRadius ?? (throat === "shaft" ? MEASURE.times(0.5, thickness) : fb.neckRadius);
  const shoulder: Measure = input.shoulderAngle ?? ref.shoulderAngle ?? 45;
  const gauge: Measure = input.stringGauge ?? ref.stringGauge ?? 0.0013;
  const rubber: Measure = input.rubberThickness ?? MEASURE.times(1 / 3, thickness);
  const pitch: Measure = input.holePitch ?? ref.holePitch ?? 0.022;
  const holeRadius: Measure = MEASURE.times(0.5, input.holeDiameter ?? ref.holeDiameter ?? 0.011);
  const mains = input.mains ?? sport.mains ?? 16;
  const crosses = input.crosses ?? sport.crosses ?? 19;
  const holeRings: number = input.holeRings ?? 3;
  const massKg: Measure =
    input.massKg ??
    (bands.mass !== undefined && "minimum" in bands.mass
      ? bandMiddle(bands.mass)
      : (ref.mass ?? fb.mass));
  const colors = { ...RACQUET_COLORS.racket, ...input.colors };

  const gripRadius: Measure = MEASURE.times(0.5, gripDiameter);
  const radii = { x: MEASURE.times(0.5, headWidth), y: MEASURE.times(0.5, headLength) };
  const bottom: Measure = MEASURE.times(-1, radii.y);
  const middle: Measure = MEASURE.less(length, radii.y);
  const foot: Measure = MEASURE.less(handleLength, middle);

  const crown: IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string> = {
    center: { x: 0, y: 0 },
    radii,
    from: MEASURE.less(shoulder, 90),
    to: MEASURE.less(270, shoulder),
    segments: (3 * SEGMENTS) / 4,
  };
  const oval: IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string> = {
    center: { x: 0, y: 0 },
    radii,
    from: 0,
    to: 360,
    segments: build === "core" ? PADEL_SEGMENTS : SEGMENTS,
  };
  const opening: IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string> = {
    center: { x: 0, y: 0 },
    radii: { x: MEASURE.less(radii.x, rimWidth), y: MEASURE.less(radii.y, rimWidth) },
    from: 0,
    to: 360,
    segments: SEGMENTS,
  };
  const armed: Outline = [
    crown,
    { x: MEASURE.times(-1, neckRadius), y: foot },
    { x: neckRadius, y: foot },
  ];
  const fork: Measure = MEASURE.plus(foot, MEASURE.times(2, rimWidth));
  const gap: Outline = [
    {
      center: { x: 0, y: MEASURE.times(-0.5, rimWidth) },
      radii,
      from: MEASURE.less(270, MEASURE.times(0.5, shoulder)),
      to: MEASURE.plus(270, MEASURE.times(0.5, shoulder)),
      segments: SEGMENTS / 8,
    },
    { x: MEASURE.times(0.5, neckRadius), y: fork },
    { x: MEASURE.times(-0.5, neckRadius), y: fork },
  ];
  const body: Outline = throat === "split" ? armed : [oval];
  const gaps: Outline[] = throat === "split" ? [gap] : [];
  const headDrawing: NonNullable<IStandingBodies.ISolid["drawing"]> = {
    type: "finish",
    unit: "z",
    bodies: [{ form: { type: "edge", stations: HEAD_EDGES[build] } }],
  };

  const solids: Record<string, IStandingBodies.Solid> = {
    handle: {
      material: "composite",
      color: colors.handle,
      weight: { type: "allocated" },
      // The wooden scales of a table tennis bat are flatter than the nominal grip.
      shape: build === "blade"
        ? { type: "box", width: gripDiameter, height: handleLength, depth: MEASURE.times(0.8, gripDiameter) }
        : {
            type: "tube",
            stations: [
              { y: 0, outer: gripRadius },
              { y: handleLength, outer: gripRadius },
            ],
            segments: built.flats,
            radii: "face",
          },
      ...(build === "blade" ? { at: [0, MEASURE.times(0.5, handleLength), 0] as const } : {}),
      drawing: dressOf(RACQUET_DRESSES[build], "handle"),
    },
  };

  if (throat === "shaft") {
    const shaftTop: Measure = MEASURE.plus(
      middle,
      MEASURE.plus(bottom, build === "strung" ? MEASURE.times(0.5, rimWidth) : neckRadius),
    );
    solids["throat"] = {
      material: "composite",
      color: colors.throat,
      weight: { type: "allocated" },
      shape: {
        type: "strut",
        radius: neckRadius,
        from: { part: null, offset: { y: handleLength } },
        to: { part: null, offset: { y: shaftTop } },
      },
    };
  }

  if (build === "strung") {
    solids["head"] = {
      material: "composite",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: {
        type: "extrusion",
        outer: body,
        holes: [[opening], ...gaps],
        depth: thickness,
      },
      at: [0, middle, 0],
      drawing: headDrawing,
    };
    solids["strings"] = {
      material: "nylon",
      color: colors.strings,
      weight: { type: "allocated" },
      // The ball meets the whole bed. Its two layers of twine are drawn only once.
      opacity: 0,
      shape: {
        type: "extrusion",
        outer: [opening],
        depth: MEASURE.times(2, gauge),
      },
      at: [0, middle, 0],
    };
    solids["twine"] = {
      material: "nylon",
      color: colors.strings,
      weight: { type: "drawing" },
      shape: racketStrings<string>(opening, gauge, mains, crosses),
      at: [0, middle, 0],
    };
  } else if (build === "blade") {
    const wood: Measure = MEASURE.less(thickness, MEASURE.times(2, rubber));
    solids["head"] = {
      material: "wood",
      color: colors.blade,
      weight: { type: "allocated" },
      shape: {
        type: "extrusion",
        outer: [
          crown,
          { x: MEASURE.times(-1, gripRadius), y: bottom },
          { x: gripRadius, y: bottom },
        ],
        depth: wood,
      },
      at: [0, middle, 0],
      drawing: headDrawing,
    };
    const sideOffset: Measure = MEASURE.times(0.5, MEASURE.plus(wood, rubber));
    solids["frontRubber"] = {
      material: "rubber",
      color: colors.frontRubber,
      weight: { type: "allocated" },
      shape: { type: "extrusion", outer: [crown], depth: rubber },
      at: [0, middle, sideOffset],
    };
    solids["backRubber"] = {
      material: "rubber",
      color: colors.backRubber,
      weight: { type: "allocated" },
      shape: { type: "extrusion", outer: [crown], depth: rubber },
      at: [0, middle, MEASURE.times(-1, sideOffset)],
    };
  } else {
    solids["head"] = {
      material: "composite",
      color: colors.core,
      weight: { type: "allocated" },
      shape: {
        type: "extrusion",
        outer: body,
        holes: gaps,
        holeGrid: { rings: holeRings, pitch, radius: holeRadius, segments: 8 },
        depth: thickness,
      },
      at: [0, middle, 0],
      drawing: headDrawing,
    };
  }

  const sites: Record<string, IStandingBodies.ISite> = {
    grip: roundGrip([0, MEASURE.times(0.5, handleLength), 0], handleLength, gripRadius),
    face: {
      at: [0, middle, build === "strung" ? gauge : MEASURE.times(0.5, thickness)],
      turn: PART_FRAMES.Y_TO_POS_Z,
      surface: { type: "rectangle", width: headWidth, depth: headLength },
    },
    sweetSpot: {
      at: [0, middle, 0],
      surface: { type: "point" },
    },
  };

  let arm: ((part: IAutoMoviePartAssembly) => IAutoMoviePartAssembly) | undefined;
  if (throat === "split") {
    const joint = ellipsePoint("racketThroat", radii.y, radii.x, shoulder);
    const armBottom: Measure = handleLength;
    const armTop: Measure = MEASURE.less(middle, joint.x);
    const armRun: Measure = MEASURE.less(armTop, armBottom);
    const armX: Measure = MEASURE.times(-0.5, MEASURE.plus(neckRadius, joint.y));
    const across: Measure = MEASURE.less(neckRadius, joint.y);
    sites["throat"] = roundGrip(
      [armX, MEASURE.plus(armBottom, MEASURE.times(0.5, armRun)), 0],
      { dimension: "armLength" },
      MEASURE.times(0.25, MEASURE.plus(rimWidth, thickness)),
      { out: [0, 0, -1], along: [across, armRun, 0] },
    );
    arm = (part) => joint.bind(passedOn(part, {
      bindings: { across, armRun },
      draw: {
        family: "racketArm",
        units: { across: "m", armRun: "m", armLength: "m" },
        laws: { armLength: { type: "distance", offsets: ["across", "armRun"] } },
      },
    }));
  }

  const racket = declareStandingBodies({
    base: "racket",
    bodies: {
      racket: {
        solids,
        sites,
      },
    },
    totalKg: massKg,
    ...(build === "strung" ? {
      counts: {
        mains: { count: mains, least: 1, reason: "Main strings run along the head." },
        crosses: { count: crosses, least: 1, reason: "Cross strings run across the head." },
      },
    } : build === "core" ? {
      counts: {
        holeRings: { count: holeRings, least: 0, reason: "Count whole rings from the centre hole." },
      },
    } : {}),
  });
  return arm === undefined ? racket : arm(racket);
}
