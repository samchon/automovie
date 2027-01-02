import { CLAY_WORKPIECE_REFERENCE } from "./CLAY_WORKPIECE_REFERENCE";
import { CLAY_WORKPIECE_PROFILES } from "./CLAY_WORKPIECE_PROFILES";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeTube,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartSurface,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFormMorph } from "../../../primitives/media/AutoMovieArchetypeFormMorph";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import type { AutoMovieArchetypeClayWorkpiece } from "../../../templates/props/AutoMovieArchetypeClayWorkpiece";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type SizeKey = Exclude<AutoMovieArchetypeClayWorkpiece.Dimension, "mass">;
type Tube = IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeTube, string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

const WET_CLAY_KG_PER_M3: number = 1800;
const DEFAULT_CLAY_COLOR: string = "#9c6b4a";

function site(
  xyz: readonly [Measure, Measure, Measure],
  out: readonly [number, number, number],
  along: readonly [number, number, number],
  surface: Surface["surface"],
): Surface {
  return { frame: { type: "facing", xyz, out, along }, surface, material: "ceramic" };
}

function stretch(
  start: Readonly<Record<SizeKey, Measure>>,
  height: Measure,
  radial: Measure,
): Readonly<Record<SizeKey, Measure>> {
  const axial: Measure = AutoMovieArchetypeMeasure.ratio(height, start.height);
  return {
    height,
    floorThickness: AutoMovieArchetypeMeasure.product([axial, start.floorThickness]),
    baseDiameter: AutoMovieArchetypeMeasure.product([radial, start.baseDiameter]),
    floorDiameter: AutoMovieArchetypeMeasure.product([radial, start.floorDiameter]),
    bellyDiameter: AutoMovieArchetypeMeasure.product([radial, start.bellyDiameter]),
    hollowDiameter: AutoMovieArchetypeMeasure.product([radial, start.hollowDiameter]),
    rimDiameter: AutoMovieArchetypeMeasure.product([radial, start.rimDiameter]),
    mouthDiameter: AutoMovieArchetypeMeasure.product([radial, start.mouthDiameter]),
  };
}

function buildStage(
  size: Readonly<Record<SizeKey, Measure>>,
  profile: AutoMovieArchetypeClayWorkpiece.IProfile,
): {
  readonly floor: Tube;
  readonly wall: Tube;
  readonly places: {
    readonly leftOuterWall: readonly [Measure, Measure, Measure];
    readonly rightOuterWall: readonly [Measure, Measure, Measure];
    readonly inside: readonly [Measure, Measure, Measure];
    readonly innerEdge: readonly [Measure, Measure, Measure];
    readonly rimTop: readonly [Measure, Measure, Measure];
  };
} {
  const { height, floorThickness } = size;
  const base: Measure = AutoMovieArchetypeMeasure.product([0.5, size.baseDiameter]);
  const lip: number = profile.shoulder[3].up;
  const up = (share: number): Measure =>
    AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.product([1 - share, floorThickness]),
      AutoMovieArchetypeMeasure.product([share, height]),
    ]);
  const radius = (
    from: Extract<SizeKey, `${string}Diameter`>,
    to: Extract<SizeKey, `${string}Diameter`>,
    into: number,
  ): Measure =>
    AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.product([0.5 * (1 - into), size[from]]),
      AutoMovieArchetypeMeasure.product([0.5 * into, size[to]]),
    ]);
  const floor: Tube = {
    type: "tube",
    stations: [
      { y: 0, outer: base },
      { y: floorThickness, outer: base },
    ],
  };
  const wall: Tube = {
    type: "tube",
    stations: [
      ...([{ up: 0, into: 0 }, ...profile.foot, { up: 1, into: 1 }] as const).map(
        ({ up: of, into }) => ({
          y: up(of * profile.belly),
          outer: radius("baseDiameter", "bellyDiameter", into),
          inner: radius("floorDiameter", "hollowDiameter", into),
        }),
      ),
      ...profile.shoulder.map((row) => ({
        y: up(row.up),
        outer: radius("bellyDiameter", "rimDiameter", row.into),
        inner: radius("hollowDiameter", "mouthDiameter", row.into),
      })),
      {
        y: height,
        outer: radius("rimDiameter", "mouthDiameter", profile.round),
        inner: radius("rimDiameter", "mouthDiameter", 1 - profile.round),
      },
    ],
  };
  return {
    floor,
    wall,
    places: {
      leftOuterWall: [AutoMovieArchetypeMeasure.product([0.5, size.bellyDiameter]), up(profile.belly), 0],
      rightOuterWall: [AutoMovieArchetypeMeasure.product([-0.5, size.bellyDiameter]), up(profile.belly), 0],
      inside: [0, floorThickness, 0],
      innerEdge: [AutoMovieArchetypeMeasure.product([0.5, size.mouthDiameter]), up(lip), 0],
      rimTop: [radius("rimDiameter", "mouthDiameter", 0.5), height, 0],
    },
  };
}

/** Wet clay at a throwing stage composed from profiled floor and wall leaves with optional morphing. */
export function declareClayWorkpiecePart(
  params: AutoMovieArchetypeClayWorkpiece.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeClayWorkpiece.REFERENCE = CLAY_WORKPIECE_REFERENCE;
  const profiles: typeof AutoMovieArchetypeClayWorkpiece.PROFILES = CLAY_WORKPIECE_PROFILES;
  const kind: AutoMovieArchetypeClayWorkpiece.Kind = params.kind ?? "mound";
  const own = reference[kind];
  const initial: Readonly<Record<SizeKey, Measure>> = {
    baseDiameter: params.baseDiameter ?? own.baseDiameter,
    bellyDiameter: params.bellyDiameter ?? own.bellyDiameter,
    rimDiameter: params.rimDiameter ?? own.rimDiameter,
    floorDiameter: params.floorDiameter ?? own.floorDiameter,
    hollowDiameter: params.hollowDiameter ?? own.hollowDiameter,
    mouthDiameter: params.mouthDiameter ?? own.mouthDiameter,
    height: params.height ?? own.height,
    floorThickness: params.floorThickness ?? own.floorThickness,
  };
  const authored: boolean =
    params.baseDiameter !== undefined ||
    params.bellyDiameter !== undefined ||
    params.rimDiameter !== undefined ||
    params.floorDiameter !== undefined ||
    params.hollowDiameter !== undefined ||
    params.mouthDiameter !== undefined ||
    params.height !== undefined ||
    params.floorThickness !== undefined ||
    params.profile !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : own.mass);
  const color: string = params.color ?? DEFAULT_CLAY_COLOR;
  const ownProfile: AutoMovieArchetypeClayWorkpiece.IProfile = {
    ...profiles[kind],
    ...params.profile,
  };
  const stage = buildStage(initial, ownProfile);

  const units: Record<string, AutoMovieModelUnit> = {};
  const values: Record<string, Measure> = {};
  const laws: Record<string, IAutoMovieModelDeclaration.IMeasure> = {};
  const drawStage = (
    start: Readonly<Record<SizeKey, Measure>>,
    nextHeight: Measure,
    name: string,
  ): Readonly<Record<SizeKey, Measure>> => {
    const before: string = `${name}Before`;
    const after: string = `${name}After`;
    const radialName: string = `${name}RadiusRatio`;
    const radial = AutoMovieArchetypeMeasure.quantity(radialName);
    units[before] = "m";
    units[after] = "m";
    units[radialName] = "";
    values[before] = start.height;
    values[after] = nextHeight;
    const area: Measure = AutoMovieArchetypeMeasure.ratio(
      AutoMovieArchetypeMeasure.quantity(before),
      AutoMovieArchetypeMeasure.quantity(after),
    );
    laws[radialName] = AutoMovieArchetypeMeasure.solve({
      measure: AutoMovieArchetypeMeasure.product([
        AutoMovieArchetypeMeasure.product([radial, radial]),
        AutoMovieArchetypeMeasure.quantity(after),
      ]),
      value: AutoMovieArchetypeMeasure.quantity(before),
      minimum: 0,
      maximum: AutoMovieArchetypeMeasure.greatest([1, area]),
    });
    return stretch(start, nextHeight, radial);
  };

  let current: Readonly<Record<SizeKey, Measure>> = initial;
  let currentProfile: AutoMovieArchetypeClayWorkpiece.IProfile = ownProfile;
  const later = (params.later ?? []).flatMap((next, index) => {
    if ("stretchTo" in next) {
      const mid: Measure = AutoMovieArchetypeMeasure.product([
        0.5,
        AutoMovieArchetypeMeasure.sum([current.height, next.stretchTo]),
      ]);
      const half = drawStage(current, mid, `mid${index}`);
      current = drawStage(current, next.stretchTo, `end${index}`);
      return [
        { at: index + 0.5, ...buildStage(half, currentProfile) },
        { at: index + 1, ...buildStage(current, currentProfile) },
      ];
    }
    current = next;
    currentProfile = { ...profiles[next.kind], ...next.profile };
    return [{ at: index + 1, ...buildStage(current, currentProfile) }];
  });

  const baseRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, initial.baseDiameter]);
  const rimWidth: Measure = AutoMovieArchetypeMeasure.product([
    0.5 - ownProfile.round,
    AutoMovieArchetypeMeasure.difference(initial.rimDiameter, initial.mouthDiameter),
  ]);
  const clayWeight: IAutoMoviePartLeaf["element"]["weight"] = allocated
    ? { type: "allocated" }
    : { type: "density", kgPerM3: WET_CLAY_KG_PER_M3 };

  const basePort: IAutoMoviePartLeaf.IPort = {
    accepts: "both",
    frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
  };
  const floorBase: Omit<IAutoMoviePartLeaf, "type" | "form"> = {
    element: {
      material: "ceramic",
      color,
      weight: clayWeight,
      shape: stage.floor,
    },
    ports: { base: basePort },
    sites: {
      mount: site([0, 0, 0], [0, -1, 0], [1, 0, 0], { type: "round", radius: baseRadius }),
      inside: site(stage.places.inside, [0, 1, 0], [1, 0, 0], {
        type: "round",
        radius: AutoMovieArchetypeMeasure.product([0.5, initial.floorDiameter]),
      }),
    },
  };
  const wallBase: Omit<IAutoMoviePartLeaf, "type" | "form"> = {
    element: {
      material: "ceramic",
      color,
      weight: clayWeight,
      shape: stage.wall,
    },
    ports: { base: basePort },
    sites: {
      leftOuterWall: site(stage.places.leftOuterWall, [1, 0, 0], [0, 1, 0], { type: "point" }),
      rightOuterWall: site(stage.places.rightOuterWall, [-1, 0, 0], [0, 1, 0], { type: "point" }),
      innerEdge: site(stage.places.innerEdge, [-1, 0, 0], [0, 1, 0], { type: "point" }),
      rimTop: site(stage.places.rimTop, [0, 1, 0], [1, 0, 0], {
        type: "round",
        radius: AutoMovieArchetypeMeasure.product([0.5, rimWidth]),
      }),
    },
  };

  const floorLeaf: IAutoMoviePartLeaf =
    later.length > 0
      ? AutoMovieArchetypeFormMorph.part({
          part: floorBase,
          control: "floorWorked",
          follows: { solid: true, ports: true, mass: "kept" },
          rows: [
            { at: 0 },
            ...later.map((next) => ({
              at: next.at,
              shape: next.floor,
              sites: {
                inside: next.places.inside,
              },
            })),
          ],
        })
      : AutoMovieArchetypePart.leaf(floorBase);

  const wallLeaf: IAutoMoviePartLeaf =
    later.length > 0
      ? AutoMovieArchetypeFormMorph.part({
          part: wallBase,
          control: "worked",
          follows: { solid: true, ports: true, mass: "kept" },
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
        })
      : AutoMovieArchetypePart.leaf(wallBase);

  const rig = AutoMovieArchetypePart.frame({
    floor: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
  });
  const hasLaws: boolean = Object.keys(laws).length > 0;
  const fixedNumeric: Record<string, number> = {};
  const bindings: Record<string, Measure> = {};
  for (const [key, expr] of Object.entries(values)) {
    if (typeof expr === "number") fixedNumeric[key] = expr;
    else bindings[key] = expr;
  }
  const draw = hasLaws
    ? AutoMovieArchetypeDraw.draw({
        family: "clayWorkpiece",
        units,
        ...(Object.keys(fixedNumeric).length > 0 ? { fixed: fixedNumeric } : {}),
        laws,
      })
    : undefined;

  const useOptions = Object.keys(bindings).length > 0 ? { bindings } : undefined;

  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(draw === undefined ? {} : { draw }),
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      floor: AutoMovieArchetypePart.use(floorLeaf, useOptions),
      wall: AutoMovieArchetypePart.use(wallLeaf, useOptions),
    },
    joins: {
      floor: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "floor"),
        AutoMovieArchetypePart.ref("floor", "base"),
      ),
      wall: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "floor"),
        AutoMovieArchetypePart.ref("wall", "base"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    ...(later.length > 0
      ? {
          controls: {
            worked: { channel: "worked" },
            floorWorked: { channel: "floorWorked" },
          },
          rig: {
            channels: [
              AutoMovieArchetypeCoupling.channel({
                id: "worked",
                unit: "1",
                range: { least: 0, most: params.later?.length ?? 0 },
                rest: 0,
              }),
              AutoMovieArchetypeCoupling.channel({
                id: "floorWorked",
                unit: "1",
                range: { least: 0, most: params.later?.length ?? 0 },
                rest: 0,
              }),
            ],
            couplings: [
              AutoMovieArchetypeCoupling.follow({
                id: "floorWorkedGear",
                leader: "worked",
                follower: "floorWorked",
              }),
            ],
          },
        }
      : {}),
    sites: {
      mount: AutoMovieArchetypePart.ref("floor", "mount"),
      inside: AutoMovieArchetypePart.ref("floor", "inside"),
      leftOuterWall: AutoMovieArchetypePart.ref("wall", "leftOuterWall"),
      rightOuterWall: AutoMovieArchetypePart.ref("wall", "rightOuterWall"),
      innerEdge: AutoMovieArchetypePart.ref("wall", "innerEdge"),
      rimTop: AutoMovieArchetypePart.ref("wall", "rimTop"),
    },
  });
}
