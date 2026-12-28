import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeTube,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";
import { MEASURE } from "../authored-measures/MEASURE";
import { CLAY_COLOR } from "../clay-workpiece/CLAY_COLOR";
import { CLAY_WORKPIECE_PROFILES } from "../clay-workpiece/CLAY_WORKPIECE_PROFILES";
import { FIXTURE_DRESSES } from "../fixture-detail/FIXTURE_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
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
  const later = (params.later ?? []).map((next) =>
    buildStage(next, { ...CLAY_WORKPIECE_PROFILES[next.kind], ...next.profile }),
  );
  const baseRadius: Measure = times(0.5, size.baseDiameter);
  const floorVolume: Measure = product<string>(Math.PI, baseRadius, baseRadius, size.floorThickness);
  const wallOuter: Measure = times(0.5, size.bellyDiameter);
  const wallVolume: Measure = product<string>(
    Math.PI,
    wallOuter,
    wallOuter,
    less(size.height, size.floorThickness),
  );
  const rimWidth: Measure = times(0.5 - ownProfile.round, less(size.rimDiameter, size.mouthDiameter));

  return declareObjectPart({
    kg,
    pieces: {
      floor: {
        shape: stage.floor,
        matter: "ceramic",
        kgPerM3: WET_CLAY,
        volume: floorVolume,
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
                control: "floorWorked",
                rows: [
                  { at: 0 },
                  ...later.map((next, index) => ({
                    at: index + 1,
                    shape: next.floor,
                    sites: { inside: next.places.inside },
                  })),
                ],
              },
            }
          : {}),
      },
      wall: {
        shape: stage.wall,
        matter: "ceramic",
        kgPerM3: WET_CLAY,
        volume: wallVolume,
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
                control: "worked",
                rows: [
                  { at: 0 },
                  ...later.map((next, index) => ({
                    at: index + 1,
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

function buildStage(
  size: Readonly<Record<SizeKey, Measure>>,
  { belly, shoulder, foot, round }: AutoMovieArchetypeClayWorkpiece.IProfile,
) {
  const { height, floorThickness: floor } = size;
  const base: Measure = times(0.5, size.baseDiameter);
  const lip: number = shoulder[3].up;
  const up = (share: number): Measure => plus(times(1 - share, floor), times(share, height));
  const radius = (
    from: Extract<SizeKey, `${string}Diameter`>,
    to: Extract<SizeKey, `${string}Diameter`>,
    into: number,
  ): Measure => plus(times(0.5 * (1 - into), size[from]), times(0.5 * into, size[to]));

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
        y: up(of * belly),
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
        inner: radius("rimDiameter", "mouthDiameter", 1 - round),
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
