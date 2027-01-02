import { ASHTRAY_MODELS } from "./ASHTRAY_MODELS";
import { ASHTRAY_BUILD } from "./ASHTRAY_BUILD";
import { ASHTRAY_COLORS } from "./ASHTRAY_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeAshtray } from "../../../templates/props/AutoMovieArchetypeAshtray";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

function matter(
  kind: AutoMovieArchetypeMatter.Kind,
  allocated: boolean,
  color: string,
  roughness: number,
) {
  const base = allocated
    ? AutoMovieArchetypeMatter.shared(kind)
    : AutoMovieArchetypeMatter.weighed(kind);
  return { ...base, color, roughness };
}

/** A glass ashtray whose rim rises between notches, each notch bottom a `rest-N` site. */
export function declareAshtrayPart(
  params: AutoMovieArchetypeAshtray.IPartParams = {},
): IAutoMoviePartAssembly {
  const models: typeof AutoMovieArchetypeAshtray.MODELS = ASHTRAY_MODELS;
  const build: typeof AutoMovieArchetypeAshtray.BUILD = ASHTRAY_BUILD;
  const defaultColors: typeof AutoMovieArchetypeAshtray.COLORS = ASHTRAY_COLORS;
  const model: AutoMovieArchetypeAshtray.Model = params.model ?? "nachtmann";
  const figures = models[model];
  const diameter: Measure = params.diameter ?? figures.diameter ?? 0.1;
  const height: Measure = params.height ?? figures.height ?? 0.03;
  const wall: Measure = params.wall ?? build.wall;
  const floor: Measure = build.floor;
  const notches = { ...build.notches, ...params.notches };
  const authored: boolean =
    params.diameter !== undefined ||
    params.height !== undefined ||
    params.wall !== undefined ||
    params.matter !== undefined ||
    params.notches !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : figures.mass);
  const kind: AutoMovieArchetypeMatter.Kind = params.matter ?? build.material;
  const color: string = params.color ?? defaultColors.body;
  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const footRadius: Measure = AutoMovieArchetypeMeasure.product([build.foot, radius]);
  const bore: Measure = AutoMovieArchetypeMeasure.difference(radius, wall);
  const cut: Measure = AutoMovieArchetypeMeasure.product([
    notches.depth,
    AutoMovieArchetypeMeasure.difference(height, floor),
  ]);
  const bottom: Measure = AutoMovieArchetypeMeasure.difference(height, cut);
  const rimHeight: Measure = notches.count === 0 ? height : bottom;
  const vesselLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.vessel({
    matter: matter(kind, allocated, color, build.roughness),
    stations: [
      { y: 0, radius: footRadius },
      { y: rimHeight, radius },
    ],
    wall,
    floor,
  });
  const bodyLeaf: IAutoMoviePartLeaf = {
    ...vesselLeaf,
    sites: {
      ...vesselLeaf.sites,
      body: {
        frame: { type: "facing", xyz: [0, 0, 0], out: [0, -1, 0], along: [1, 0, 0] },
        surface: { type: "round", radius: footRadius },
        material: kind,
      },
      mouth: {
        frame: { type: "turns", xyz: [0, height, 0], turns: [] },
        surface: { type: "round", radius: bore },
        material: kind,
      },
    },
  };
  const rig = AutoMovieArchetypePart.frame({
    floor: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
  });
  const sites: Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef> = {
    rest: AutoMovieArchetypePart.ref("body", "rest"),
    body: AutoMovieArchetypePart.ref("body", "body"),
    inside: AutoMovieArchetypePart.ref("body", "inside"),
    mouth: AutoMovieArchetypePart.ref("body", "mouth"),
  };
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    rig: AutoMovieArchetypePart.use(rig),
    body: AutoMovieArchetypePart.use(bodyLeaf),
  };
  if (notches.count === 0) {
    sites.edge = AutoMovieArchetypePart.ref("body", "edge");
  } else {
    const pitch: Measure = AutoMovieArchetypeMeasure.ratio(360, notches.count);
    const halfArc: Measure = AutoMovieArchetypeMeasure.product([
      0.5,
      AutoMovieArchetypeMeasure.difference(pitch, notches.turn),
    ]);
    const middle: Measure = AutoMovieArchetypeMeasure.difference(
      radius,
      AutoMovieArchetypeMeasure.product([0.5, wall]),
    );
    const notchAngle: Measure = AutoMovieArchetypeMeasure.product([0.5, pitch]);
    const cosNotch: Measure = AutoMovieArchetypeMeasure.cos(notchAngle);
    const sinNotch: Measure = AutoMovieArchetypeMeasure.sin(notchAngle);
    const rimSolid: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
      matter: matter(kind, allocated, color, build.roughness),
      stations: [
        { y: bottom, radius, bore },
        { y: height, radius, bore },
      ],
      arc: { from: AutoMovieArchetypeMeasure.difference(0, halfArc), to: halfArc },
    });
    const rim: IAutoMoviePartLeaf = {
      ...rimSolid,
      sites: {
        edge: {
          frame: { type: "facing", xyz: [0, height, 0], out: [0, 1, 0], along: [1, 0, 0] },
          surface: {
            type: "round",
            radius: middle,
            thickness: wall,
          },
          material: kind,
        },
        rest: {
          frame: {
            type: "facing",
            xyz: [
              AutoMovieArchetypeMeasure.product([middle, cosNotch]),
              bottom,
              AutoMovieArchetypeMeasure.product([middle, sinNotch]),
            ],
            out: [0, 1, 0],
            along: [cosNotch, 0, sinNotch],
          },
          surface: {
            type: "rectangle",
            width: wall,
            depth: AutoMovieArchetypeMeasure.product([
              diameter,
              AutoMovieArchetypeMeasure.sin(
                AutoMovieArchetypeMeasure.product([0.5, notches.turn]),
              ),
            ]),
          },
          material: kind,
        },
      },
    };
    uses.rim = AutoMovieArchetypePart.use(rim, {
      course: { shape: { type: "circle" }, count: notches.count, least: 0 },
    });
    sites.edge = AutoMovieArchetypePart.ref("rim", "edge", "0");
    sites["rest-"] = { use: "rim", name: "rest", each: "copy" };
  }
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses,
    joins: {
      rest: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "floor"),
        AutoMovieArchetypePart.ref("body", "base"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites,
  });
}
