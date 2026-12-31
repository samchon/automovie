import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeCookingPot } from "../../../templates/props/AutoMovieArchetypeCookingPot";
import type { Measure } from "./Measure";
import { POT_WALL } from "./POT_WALL";
import { matterOf } from "./matterOf";

const LONG_HANDLE_LENGTH: number = 0.18;

const HANDLE_DIAMETER = { saucepan: 0.025, stockpot: 0.012 } as const;

const SIDE_HANDLE = { length: 0.1, stand: 0.03 } as const;

/** A steel saucepan or stockpot with handle(s) and optional sliding lid. */
export function declareCookingPotPart(
  params: AutoMovieArchetypeCookingPot.IPartParams,
  sizes: typeof AutoMovieArchetypeCookingPot.SIZES,
  builds: typeof AutoMovieArchetypeCookingPot.BUILDS,
  defaultColors: typeof AutoMovieArchetypeCookingPot.COLORS,
  lidFactory: typeof AutoMovieArchetypeCookingPot.lid,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeCookingPot.Kind = params.kind ?? "saucepan";
  const own = sizes[kind];
  const build = builds[kind];
  const palette = { ...defaultColors[kind], ...params.colors };
  const diameter: Measure = params.diameter ?? own.diameter;
  const height: Measure = params.height ?? own.height;
  const wall: Measure = params.wall ?? POT_WALL.wall;
  const handleDiameter: Measure = params.handleDiameter ?? HANDLE_DIAMETER[kind];
  const handleRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, handleDiameter]);
  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const level: Measure = AutoMovieArchetypeMeasure.difference(height, build.grip);
  const matterKind: AutoMovieArchetypeMatter.Kind = params.matter ?? "steel";
  const authored: boolean =
    params.diameter !== undefined ||
    params.height !== undefined ||
    params.wall !== undefined ||
    params.matter !== undefined ||
    params.handleDiameter !== undefined ||
    params.handleLength !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : own.mass);

  const body: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.vessel({
    matter: matterOf(matterKind, allocated, palette.body),
    stations: [
      { y: 0, radius },
      { y: height, radius },
    ],
    wall,
    floor: POT_WALL.floor,
  });

  const rigPorts: Record<string, IAutoMoviePartLeaf.IPort> = {
    floor: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
    ...(params.lid === undefined || params.lid === false
      ? {}
      : {
          lidMount: {
            accepts: "support" as const,
            frame: {
              type: "facing" as const,
              xyz: [0, AutoMovieArchetypeMeasure.difference(height, build.lid.lip), 0] as const,
              out: [0, 1, 0] as const,
              along: [1, 0, 0] as const,
            },
          },
        }),
  };

  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(body),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
    rest: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("rig", "floor"),
      AutoMovieArchetypePart.ref("body", "base"),
    ),
  };
  const sites: Record<string, IAutoMoviePartAssembly.IRef> = {
    rest: AutoMovieArchetypePart.ref("body", "rest"),
    inside: AutoMovieArchetypePart.ref("body", "inside"),
    mouth: AutoMovieArchetypePart.ref("body", "mouth"),
    edge: AutoMovieArchetypePart.ref("body", "edge"),
  };

  if (kind === "saucepan") {
    const length: Measure = params.handleLength ?? LONG_HANDLE_LENGTH;
    const totalLength: Measure = AutoMovieArchetypeMeasure.sum([length, wall]);
    const handleLeaf: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBar.straight({
        matter: matterOf(matterKind, allocated, palette.handle),
        length: totalLength,
        radius: handleRadius,
        bore: AutoMovieArchetypeMeasure.difference(handleRadius, POT_WALL.tube),
      }),
      sites: {
        grip: {
          frame: {
            type: "facing",
            xyz: [0, AutoMovieArchetypeMeasure.sum([wall, AutoMovieArchetypeMeasure.product([0.5, length])]), 0],
            out: [0, 0, 1],
            along: [0, 1, 0],
          },
          surface: { type: "span", length, radius: handleRadius },
          material: matterKind,
        },
      },
    };
    rigPorts.handleMount = {
      accepts: "support",
      frame: {
        type: "facing",
        xyz: [AutoMovieArchetypeMeasure.difference(radius, wall), level, 0],
        out: [1, 0, 0],
        along: [0, 1, 0],
      },
    };
    uses.handle = AutoMovieArchetypePart.use(handleLeaf);
    joins.handle = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("rig", "handleMount"),
      AutoMovieArchetypePart.ref("handle", "base"),
    );
    sites.grip = AutoMovieArchetypePart.ref("handle", "grip");
  } else {
    const barLength: Measure = params.handleLength ?? SIDE_HANDLE.length;
    const halfBar: Measure = AutoMovieArchetypeMeasure.product([0.5, barLength]);
    const stand: Measure = SIDE_HANDLE.stand;
    for (const [side, sign] of [
      ["left", 1],
      ["right", -1],
    ] as const) {
      const rootX: Measure = AutoMovieArchetypeMeasure.product([
        sign,
        AutoMovieArchetypeMeasure.difference(radius, wall),
      ]);
      const outerX: Measure = AutoMovieArchetypeMeasure.product([
        sign,
        AutoMovieArchetypeMeasure.sum([radius, stand]),
      ]);
      const barLeaf: IAutoMoviePartLeaf = {
        ...AutoMovieArchetypeBar.bent({
          matter: matterOf(matterKind, allocated, palette.handle),
          points: [
            [rootX, level, AutoMovieArchetypeMeasure.product([-1, halfBar])],
            [outerX, level, AutoMovieArchetypeMeasure.product([-1, halfBar])],
            [outerX, level, halfBar],
            [rootX, level, halfBar],
          ],
          radius: handleRadius,
          bendRadius: handleRadius,
        }),
        sites: {
          grip: {
            frame: {
              type: "facing",
              xyz: [outerX, level, 0],
              out: [sign, 0, 0],
              along: [0, 0, 1],
            },
            surface: { type: "span", length: barLength, radius: handleRadius },
            material: matterKind,
          },
        },
      };
      const key: string = `${side}Handle`;
      uses[key] = AutoMovieArchetypePart.use(barLeaf);
      joins[key] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "floor"),
        AutoMovieArchetypePart.ref(key, "base"),
      );
      sites[`${side}Grip`] = AutoMovieArchetypePart.ref(key, "grip");
    }
  }

  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  if (params.lid !== undefined && params.lid !== false) {
    const lidUse: IAutoMoviePartUse =
      params.lid === true
        ? AutoMovieArchetypePart.use(
            lidFactory({
              diameter,
              wall,
              matter: matterKind,
              colors: { lid: palette.lid, knob: palette.knob },
            }),
          )
        : "part" in params.lid
          ? params.lid
          : AutoMovieArchetypePart.use(params.lid as IAutoMoviePart);
    uses.lid = lidUse;
    joins.lid = AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("rig", "lidMount"),
      AutoMovieArchetypePart.ref("lid", "base"),
      [0, params.lift ?? build.lid.lift],
    );
    controls.lid = { joint: "lid" };
    sites.lidGrip = AutoMovieArchetypePart.ref("lid", "lidGrip");
  }

  const rig = AutoMovieArchetypePart.frame(rigPorts);
  uses.rig = AutoMovieArchetypePart.use(rig);

  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    ...(Object.keys(controls).length > 0 ? { controls } : {}),
    sites,
  });
}
