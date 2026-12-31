import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeTube,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";
import { difference } from "../authored-measures/difference";
import { MEASURE } from "../authored-measures/MEASURE";
import { scaled } from "../authored-measures/scaled";
import { CLAY_COLOR } from "../clay-workpiece/CLAY_COLOR";
import { CLAY_WORKPIECE_PROFILES } from "../clay-workpiece/CLAY_WORKPIECE_PROFILES";
import { FIXTURE_DRESSES } from "../fixture-detail/FIXTURE_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { geared } from "../rig-ties/geared";

type Measure = IObjectPart.Measure;
type SizeKey = Exclude<AutoMovieArchetypeClayWorkpiece.Dimension, "mass">;
type Tube = IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeTube, string>;

const { plus, less, times } = MEASURE;

/** Density of wet throwing clay, kg/m³. */
const WET_CLAY: number = 1800;

/**
 * A lump of wet clay at one stage of throwing, standing on the origin along `+Y`.
 *
 * When `later` supplies subsequent stages, the control `worked` interpolates both wall
 * and floor shapes along with the hand contact sites.
 */
export function declareClayWorkpiecePart(
  params: AutoMovieArchetypeClayWorkpiece.IPartParams,
  reference: typeof AutoMovieArchetypeClayWorkpiece.REFERENCE,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeClayWorkpiece.Kind = params.kind ?? "mound";
  const { size, kg } = ownSizes(reference[kind], params, [params.profile]);
  const ownProfile: AutoMovieArchetypeClayWorkpiece.IProfile = {
    ...CLAY_WORKPIECE_PROFILES[kind],
    ...params.profile,
  };
  const color: string = params.color ?? CLAY_COLOR;
  const stage = buildStage(size, ownProfile);
  const units: Record<string, AutoMovieModelUnit> = {};
  const bindings: Record<string, Measure> = {};
  const laws: Record<string, IAutoMovieModelDeclaration.IMeasure> = {};
  const drawStage = (start: Readonly<Record<SizeKey, Measure>>, height: Measure, name: string) => {
    const before = name + "Before";
    const after = name + "After";
    const radial = { dimension: name + "RadiusRatio" };
    units[before] = "m";
    units[after] = "m";
    units[radial.dimension] = "";
    bindings[before] = start.height;
    bindings[after] = height;
    // The area changes by the square of the radius ratio. Its product with
    // the new height must give the old height for each unit of original area.
    const area = { operator: "/", left: { dimension: before }, right: { dimension: after } } as const;
    laws[radial.dimension] = {
      type: "solve",
      measure: times(times(radial, radial), { dimension: after }),
      value: { dimension: before },
      minimum: 0,
      maximum: { operator: "max", left: 1, right: area },
    };
    return stretch(start, height, radial);
  };
  let current: Readonly<Record<SizeKey, Measure>> = size;
  let profile = ownProfile;
  const later = (params.later ?? []).flatMap((next, index) => {
    if ("stretchTo" in next) {
      const mid = times(0.5, plus(current.height, next.stretchTo));
      const half = drawStage(current, mid, `mid${index}`);
      current = drawStage(current, next.stretchTo, `end${index}`);
      return [
        { at: plus(index, 0.5), ...buildStage(half, profile) },
        { at: plus(index, 1), ...buildStage(current, profile) },
      ];
    }
    current = next;
    profile = { ...CLAY_WORKPIECE_PROFILES[next.kind], ...next.profile };
    return [{ at: plus(index, 1), ...buildStage(current, profile) }];
  });
  const baseRadius: Measure = times(0.5, size.baseDiameter);
  const sizing = Object.keys(laws).length
    ? { bindings, draw: { family: "clayWorkpiece", units, laws } }
    : undefined;
  const rimWidth: Measure = times(difference<never>(0.5, ownProfile.round), less(size.rimDiameter, size.mouthDiameter));

  return declareObjectPart({
    kg,
    pieces: {
      floor: {
        sizing,
        shape: stage.floor,
        matter: "ceramic",
        kgPerM3: WET_CLAY,
        color,
        ...(later.length === 0 ? { drawing: FIXTURE_DRESSES.disc } : {}),
        sites: {
          mount: {
            at: [0, 0, 0],
            turn: OBJECT_TURNS.Y_TO_NEG_Y,
            surface: { type: "round", radius: baseRadius },
            matter: "ceramic",
          },
          inside: {
            at: [0, size.floorThickness, 0],
            surface: { type: "round", radius: times(0.5, size.floorDiameter) },
            matter: "ceramic",
          },
        },
        ...(later.length > 0
          ? {
              form: {
                follows: { solid: true, ports: true, mass: "kept" },
                control: "floorWorked",
                rows: [
                  { at: 0 },
                  ...later.map((next) => ({
                    at: next.at,
                    shape: next.floor,
                    sites: { inside: next.places.inside },
                  })),
                ],
              },
            }
          : {}),
      },
      wall: {
        sizing,
        shape: stage.wall,
        matter: "ceramic",
        kgPerM3: WET_CLAY,
        color,
        sites: {
          leftOuterWall: {
            at: stage.places.leftOuterWall,
            turn: OBJECT_TURNS.Y_TO_POS_X,
            surface: { type: "point" },
            matter: "ceramic",
          },
          rightOuterWall: {
            at: stage.places.rightOuterWall,
            turn: OBJECT_TURNS.Y_TO_NEG_X,
            surface: { type: "point" },
            matter: "ceramic",
          },
          innerEdge: {
            at: stage.places.innerEdge,
            turn: OBJECT_TURNS.Y_TO_NEG_X,
            surface: { type: "point" },
            matter: "ceramic",
          },
          rimTop: {
            at: stage.places.rimTop,
            surface: { type: "round", radius: times(0.5, rimWidth) },
            matter: "ceramic",
          },
        },
        ...(later.length > 0
          ? {
              form: {
                follows: { solid: true, ports: true, mass: "kept" },
                control: "worked",
                rows: [
                  { at: 0 },
                  ...later.map((next) => ({
                    at: next.at,
                    shape: next.wall,
                    sites: {
                      leftOuterWall: next.places.leftOuterWall,
                      rightOuterWall: next.places.rightOuterWall,
                      innerEdge: next.places.innerEdge,
                      rimTop: next.places.rimTop,
                    },
                  })),
                ],
              },
            }
          : {}),
      },
    },
    ...(later.length > 0
      ? { rig: { couplings: [geared("floorWorked", "worked", 1)] } }
      : {}),
  });
}

/** Axial stretch and two transverse contractions have a product of one. */
function stretch(
  start: Readonly<Record<SizeKey, Measure>>,
  height: Measure,
  radial: Measure,
): Readonly<Record<SizeKey, Measure>> {
  const axial = MEASURE.over(height, start.height);
  return {
    height,
    floorThickness: times(axial, start.floorThickness),
    baseDiameter: times(radial, start.baseDiameter),
    floorDiameter: times(radial, start.floorDiameter),
    bellyDiameter: times(radial, start.bellyDiameter),
    hollowDiameter: times(radial, start.hollowDiameter),
    rimDiameter: times(radial, start.rimDiameter),
    mouthDiameter: times(radial, start.mouthDiameter),
  };
}

function buildStage(
  size: Readonly<Record<SizeKey, Measure>>,
  { belly, shoulder, foot, round }: AutoMovieArchetypeClayWorkpiece.IProfile,
) {
  const { height, floorThickness: floor } = size;
  const base: Measure = times(0.5, size.baseDiameter);
  const lip: number = shoulder[3].up;
  const up = (share: IAutoMovieModelDeclaration.IExpression<never>): Measure => plus(times(difference<never>(1, share), floor), times(share, height));
  const radius = (
    from: Extract<SizeKey, `${string}Diameter`>,
    to: Extract<SizeKey, `${string}Diameter`>,
    into: IAutoMovieModelDeclaration.IExpression<never>,
  ): Measure => plus(times(scaled<never>(0.5, difference<never>(1, into)), size[from]), times(scaled<never>(0.5, into), size[to]));

  const floorShape: Tube = {
    type: "tube",
    stations: [
      { y: 0, outer: base },
      { y: floor, outer: base },
    ],
  };
  const wallShape: Tube = {
    type: "tube",
    stations: [
      ...[{ up: 0, into: 0 }, ...foot, { up: 1, into: 1 }].map(({ up: of, into }) => ({
        y: up(scaled<never>(of, belly)),
        outer: radius("baseDiameter", "bellyDiameter", into),
        inner: radius("floorDiameter", "hollowDiameter", into),
      })),
      ...shoulder.map((row) => ({
        y: up(row.up),
        outer: radius("bellyDiameter", "rimDiameter", row.into),
        inner: radius("hollowDiameter", "mouthDiameter", row.into),
      })),
      {
        y: height,
        outer: radius("rimDiameter", "mouthDiameter", round),
        inner: radius("rimDiameter", "mouthDiameter", difference<never>(1, round)),
      },
    ],
  };
  return {
    floor: floorShape,
    wall: wallShape,
    places: {
      leftOuterWall: [times(0.5, size.bellyDiameter), up(belly), 0] as const,
      rightOuterWall: [times(-0.5, size.bellyDiameter), up(belly), 0] as const,
      inside: [0, floor, 0] as const,
      innerEdge: [times(0.5, size.mouthDiameter), up(lip), 0] as const,
      rimTop: [radius("rimDiameter", "mouthDiameter", 0.5), height, 0] as const,
    },
  };
}
