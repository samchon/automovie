import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";
import type { AutoMovieArchetypeSpectacles } from "../../models/props/equipment/AutoMovieArchetypeSpectacles";
import { WORN_PROP_DRAW_BANDS } from "./WORN_PROP_DRAW_BANDS";
import { WORN_PROP_DRAW_UNITS } from "./WORN_PROP_DRAW_UNITS";

type Dimension = AutoMovieArchetypeSpectacles.Dimension;
type Measure = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type OutlinePoint = IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, Dimension>;

/** Lens swatch and opacity of each declared style. */
const LOOKS: Readonly<
  Record<AutoMovieArchetypeSpectacles.Style, { color: string; opacity: number }>
> = {
  eyeglasses: { color: "#1d1f22", opacity: 0.32 },
  sunglasses: { color: "#11151b", opacity: 0.85 },
  reading: { color: "#2c3038", opacity: 0.18 },
};

/** A chamfered rectangular ring in the extrusion plane, centred on its origin. */
function chamferBox(
  halfWidth: Measure,
  halfHeight: Measure,
  chamfer: Measure,
): readonly OutlinePoint[] {
  const left = { operator: "*", left: -1, right: halfWidth } as const;
  const bottom = { operator: "*", left: -1, right: halfHeight } as const;
  const leftIn = { operator: "+", left, right: chamfer } as const;
  const bottomIn = { operator: "+", left: bottom, right: chamfer } as const;
  const rightIn = { operator: "-", left: halfWidth, right: chamfer } as const;
  const topIn = { operator: "-", left: halfHeight, right: chamfer } as const;
  return [
    { x: leftIn, y: bottom },
    { x: rightIn, y: bottom },
    { x: halfWidth, y: bottomIn },
    { x: halfWidth, y: topIn },
    { x: rightIn, y: halfHeight },
    { x: leftIn, y: halfHeight },
    { x: left, y: topIn },
    { x: left, y: bottomIn },
  ];
}

/**
 * Spectacles standing on their lenses' lower edge, the front at Z zero and a
 * hinged temple back from each end of it.
 *
 * The front is two rims holding thin tinted lenses with a bridge between them
 * and a soft pad on each side of the nose behind it. A short end piece joins
 * each corner to its hinge on the old temple line; the temple itself turns from
 * the hinge backward. The two hinges stand half and one and a half temple
 * thicknesses behind the front so folded temples lie one behind the other.
 */
export function createSpectaclesArchetype(
  params: AutoMovieArchetypeSpectacles.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSpectacles.Affordance,
  AutoMovieArchetypeSpectacles.Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const thickness = { dimension: "thickness" } as const;
  const bridge = { dimension: "bridge" } as const;
  const lensHeight = { dimension: "lensHeight" } as const;
  const style = params.style ?? "eyeglasses";
  const span = {
    required: true, minimum: 0, maximum: null, open: "minimum", unit: "m",
    source: "Measured wearable span.",
  } as const;
  const weighed = { ...span, unit: "kg", source: "Weighed item." } as const;
  const lensHeightLaw = {
    operator: "-",
    left: { operator: "-", left: height, right: thickness },
    right: thickness,
  } as const;
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "wearable",
    units: WORN_PROP_DRAW_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: "spectacles",
        options: {
          spectacles: {
            bands: WORN_PROP_DRAW_BANDS.spectacles,
            limits: {
              width: { ...span, minimum: 0.122, source: "Two 50 mm lenses, a 22 mm bridge and the frame." },
              thickness: { ...span, maximum: "height", open: "both" },
              mass: weighed,
            },
          },
        },
      },
      style: {
        value: style,
        options: {
          eyeglasses: { laws: { lensHeight: lensHeightLaw } },
          sunglasses: { laws: { lensHeight: lensHeightLaw } },
          reading: {
            limits: {
              lensHeight: {
                required: true,
                minimum: 0,
                maximum: "height",
                open: "both",
                unit: "m",
                source: "Reading lenses are shorter than the front frame height.",
              },
            },
          },
        },
      },
    },
    constraints: [
      {
        terms: { width: 1, bridge: -1, thickness: -6 },
        minimum: 0,
        reason: "A rim border, its chamfer and a lens fit on either side of the bridge.",
      },
      {
        terms: { height: 1, lensHeight: -1, thickness: -2 },
        minimum: 0,
        reason: "The rims border the lens above and below.",
      },
      {
        terms: { lensHeight: 1, thickness: -2 },
        minimum: 0,
        reason: "The lens leaves room for its chamfered corners.",
      },
      {
        terms: { height: 1, thickness: -2 },
        minimum: 0,
        reason: "The front height leaves two rim borders.",
      },
    ],
  };
  const radius = { operator: "*", left: 0.5, right: thickness } as const;
  const look = LOOKS[style];
  const temple = { operator: "*", left: 0.5, right: { operator: "-", left: width, right: thickness } } as const;
  const rear = { operator: "*", left: -1, right: depth } as const;
  const middle = { operator: "*", left: 0.7, right: height } as const;
  const halfHeight = { operator: "*", left: 0.5, right: height } as const;
  const halfThickness = { operator: "*", left: 0.5, right: thickness } as const;
  const halfBridge = { operator: "*", left: 0.5, right: bridge } as const;
  const frameWidth = { operator: "*", left: 0.5, right: { operator: "-", left: width, right: bridge } } as const;
  const halfFrame = { operator: "*", left: 0.5, right: frameWidth } as const;
  const rimCenter = { operator: "+", left: halfBridge, right: halfFrame } as const;
  const padX = { operator: "+", left: halfBridge, right: halfThickness } as const;
  const halfLensWidth = {
    operator: "*",
    left: 0.5,
    right: { operator: "-", left: frameWidth, right: { operator: "*", left: 2, right: thickness } },
  } as const;
  const halfLensHeight = { operator: "*", left: 0.5, right: lensHeight } as const;
  const rimOutline = chamferBox(halfFrame, halfHeight, thickness);
  const lensOutline = chamferBox(halfLensWidth, halfLensHeight, thickness);
  const half = { operator: "*", left: -0.5, right: thickness } as const;
  const threeHalves = { operator: "*", left: -1.5, right: thickness } as const;
  const temples = [
    {
      id: "leftTemple",
      end: "leftTempleEnd",
      hinge: "leftHinge",
      x: temple,
      hingeZ: half,
      axis: { x: 0, y: 1, z: 0 },
      out: { x: 1, y: 0, z: 0 },
    },
    {
      id: "rightTemple",
      end: "rightTempleEnd",
      hinge: "rightHinge",
      x: { operator: "*", left: -1, right: temple },
      hingeZ: threeHalves,
      axis: { x: 0, y: -1, z: 0 },
      out: { x: -1, y: 0, z: 0 },
    },
  ] as const;
  return {
    type: "model", id: params.id ?? "wearable", location: params.location,
    name: "spectacles",
    draw,
    parts: [
      {
        id: "leftRim",
        shape: { type: "extrusion", outer: rimOutline, holes: [lensOutline], depth: thickness },
        color: "#1d1f22",
      },
      {
        id: "rightRim",
        shape: { type: "extrusion", outer: rimOutline, holes: [lensOutline], depth: thickness },
        color: "#1d1f22",
      },
      {
        id: "lensLeft",
        shape: { type: "extrusion", outer: lensOutline, depth: halfThickness },
        color: look.color, opacity: look.opacity,
      },
      {
        id: "lensRight",
        shape: { type: "extrusion", outer: lensOutline, depth: halfThickness },
        color: look.color, opacity: look.opacity,
      },
      ...(["left", "right"] as const).map((side) => ({
        id: `${side}NosePad`,
        shape: {
          type: "ellipsoid" as const,
          radii: { x: halfThickness, y: thickness, z: halfThickness },
          latitudes: 6,
          longitudes: 8,
        },
        color: "#d9dde2",
        opacity: 0.6,
      })),
      {
        id: "bridge",
        shape: {
          type: "strut",
          radius,
          from: {
            part: null,
            offset: { x: halfBridge, y: halfHeight, z: halfThickness },
          },
          to: {
            part: null,
            offset: {
              x: { operator: "*", left: -1, right: halfBridge },
              y: halfHeight,
              z: halfThickness,
            },
          },
        },
        color: "#1d1f22",
      },
      ...temples.flatMap(
        ({ id, end, hingeZ, x }) =>
          [
            {
              id: end,
              shape: {
                type: "strut",
                radius,
                from: { part: null, offset: { x, y: middle } },
                to: { part: null, offset: { x, y: middle, z: hingeZ } },
              },
              color: "#1d1f22",
            },
            {
              id,
              shape: {
                type: "strut",
                radius,
                from: { part: null, offset: { x, y: middle, z: hingeZ } },
                to: { part: null, offset: { x, y: middle, z: rear } },
              },
              color: "#1d1f22",
            },
          ] as const,
      ),
    ],
    connections: [
      {
        parent: { part: null, offset: { x: rimCenter, y: halfHeight, z: halfThickness } },
        child: { part: "leftRim" },
      },
      {
        parent: { part: null, offset: { x: { operator: "*", left: -1, right: rimCenter }, y: halfHeight, z: halfThickness } },
        child: { part: "rightRim" },
      },
      ...(["left", "right"] as const).map((side) => ({
        parent: {
          part: null,
          offset: {
            x: side === "left" ? padX : { operator: "*" as const, left: -1, right: padX },
            y: { operator: "*" as const, left: 0.4, right: height },
            z: { operator: "*" as const, left: -0.5, right: thickness },
          },
        },
        child: { part: `${side}NosePad` },
      })),
      {
        parent: { part: null, offset: { x: rimCenter, y: halfHeight, z: halfThickness } },
        child: { part: "lensLeft" },
      },
      {
        parent: { part: null, offset: { x: { operator: "*", left: -1, right: rimCenter }, y: halfHeight, z: halfThickness } },
        child: { part: "lensRight" },
      },
    ],
    joints: temples.map(
      ({ hinge, id, axis, x, hingeZ }) =>
        ({
          id: hinge,
          kind: "hinge",
          at: {
            part: null,
            offset: { x, y: middle, z: hingeZ },
            axes: "model",
            facing: { out: axis, along: { x: 0, y: 0, z: -1 } },
          },
          travel: 90,
          carries: [id],
          rides: null,
        }) as const,
    ),
    sites: [
      {
        id: "hold",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: halfHeight, z: halfThickness },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
      },
      {
        id: "wear",
        kind: "socket",
        at: {
          part: null,
          offset: { y: { operator: "*", left: 0.4, right: height } },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "bridge",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: { y: halfHeight, z: thickness },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: bridge,
        depth: thickness,
      },
      {
        id: "rimLeft",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "leftRim",
          align: { x: "max", y: "center" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
      },
      {
        id: "rimRight",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "rightRim",
          align: { x: "min", y: "center" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
      },
      ...temples.flatMap(
        ({ id, hinge, out }) =>
          [
            {
              id: id === "leftTemple" ? "templeLeft" : "templeRight",
              kind: "handle",
              symmetry: "round",
              at: {
                part: id,
                align: { y: "center" },
                axes: "model",
                facing: { out, along: { x: 0, y: 0, z: -1 } },
              },
              grip: "precision",
              aperture: thickness,
              rides: hinge,
            },
            {
              id: id === "leftTemple" ? "templeTipLeft" : "templeTipRight",
              kind: "handle",
              symmetry: "round",
              at: {
                part: id,
                align: { y: "max" },
                axes: "model",
                facing: { out, along: { x: 0, y: 0, z: -1 } },
              },
              grip: "precision",
              aperture: thickness,
              rides: hinge,
            },
          ] as const,
      ),
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
