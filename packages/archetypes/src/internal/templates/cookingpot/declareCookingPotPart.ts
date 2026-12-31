import type {
  IAutoMovieModelDeclaration,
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

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

const POT_WALL = { wall: 0.0015, floor: 0.003, tube: 0.001 } as const;
const LONG_HANDLE_LENGTH: number = 0.18;
const HANDLE_DIAMETER = { saucepan: 0.025, stockpot: 0.012 } as const;
const SIDE_HANDLE = { length: 0.1, stand: 0.03 } as const;
const LID_PLATE: number = 0.0015;

function matterOf(
  kind: AutoMovieArchetypeMatter.Kind,
  allocated: boolean,
  color: string,
) {
  const base = allocated
    ? AutoMovieArchetypeMatter.shared(kind)
    : AutoMovieArchetypeMatter.weighed(kind);
  return { ...base, color };
}

/** Declare a pot lid standing on its lip, with knob and downward `seat` site. */
export function declarePotLidPart(
  params: AutoMovieArchetypeCookingPot.ILidPartParams,
  build: AutoMovieArchetypeCookingPot.ILidBuild,
  defaultColors: AutoMovieArchetypeCookingPot.IColors,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeMatter.Kind = params.matter ?? "steel";
  const lip: Measure = params.lip ?? build.lip;
  const plateThick: Measure = params.plate ?? LID_PLATE;
  const wall: Measure = params.wall ?? POT_WALL.wall;
  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, params.diameter]);
  const outer: Measure = AutoMovieArchetypeMeasure.difference(
    radius,
    AutoMovieArchetypeMeasure.sum([wall, build.slack]),
  );
  const bore: Measure = AutoMovieArchetypeMeasure.difference(outer, plateThick);
  const lidColor: string = params.colors?.lid ?? defaultColors.lid;
  const knobColor: string = params.colors?.knob ?? defaultColors.knob;
  const allocated: boolean = params.kg !== undefined;
  const topY: Measure = AutoMovieArchetypeMeasure.sum([lip, plateThick]);
  const knobStemRadius: Measure = AutoMovieArchetypeMeasure.product([
    0.5,
    build.knob.neck,
    build.knob.diameter,
  ]);
  const knobRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, build.knob.diameter]);
  const knobBaseY: Measure = AutoMovieArchetypeMeasure.sum([topY, build.knob.stem]);

  const lipLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
    matter: matterOf(kind, allocated, lidColor),
    stations: [
      { y: 0, radius: outer, bore },
      { y: lip, radius: outer, bore },
    ],
  });
  const plateLeaf: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeTurned.solid({
      matter: matterOf(kind, allocated, lidColor),
      stations: [
        { y: 0, radius },
        { y: plateThick, radius },
      ],
    }),
    sites: {
      seat: {
        frame: { type: "facing", xyz: [0, 0, 0], out: [0, -1, 0], along: [1, 0, 0] },
        surface: { type: "round", radius },
        material: kind,
      },
    },
  };
  const stemLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
    matter: matterOf("plastic", allocated, knobColor),
    stations: [
      { y: 0, radius: knobStemRadius },
      { y: build.knob.stem, radius: knobStemRadius },
    ],
  });
  const knobLeaf: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeTurned.solid({
      matter: matterOf("plastic", allocated, knobColor),
      stations: [
        { y: 0, radius: knobRadius },
        { y: build.knob.height, radius: knobRadius },
      ],
    }),
    sites: {
      lidGrip: {
        frame: {
          type: "facing",
          xyz: [0, AutoMovieArchetypeMeasure.product([0.5, build.knob.height]), 0],
          out: [0, 0, 1],
          along: [0, 1, 0],
        },
        surface: { type: "span", length: build.knob.height, radius: knobRadius },
        material: "plastic",
      },
    },
  };

  const rig = AutoMovieArchetypePart.frame({
    floor: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
    plateMount: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, lip, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
    stemMount: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, topY, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
    knobMount: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, knobBaseY, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
  });

  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(params.kg === undefined ? {} : { totalKg: params.kg }),
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      lip: AutoMovieArchetypePart.use(lipLeaf),
      plate: AutoMovieArchetypePart.use(plateLeaf),
      stem: AutoMovieArchetypePart.use(stemLeaf),
      knob: AutoMovieArchetypePart.use(knobLeaf),
    },
    joins: {
      lip: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "floor"),
        AutoMovieArchetypePart.ref("lip", "base"),
      ),
      plate: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "plateMount"),
        AutoMovieArchetypePart.ref("plate", "base"),
      ),
      stem: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "stemMount"),
        AutoMovieArchetypePart.ref("stem", "base"),
      ),
      knob: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "knobMount"),
        AutoMovieArchetypePart.ref("knob", "base"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites: {
      lidGrip: AutoMovieArchetypePart.ref("knob", "lidGrip"),
      seat: AutoMovieArchetypePart.ref("plate", "seat"),
    },
  });
}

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
