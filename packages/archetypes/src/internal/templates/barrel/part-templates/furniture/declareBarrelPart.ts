import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFilling } from "../../../../../primitives/media/AutoMovieArchetypeFilling";
import { AutoMovieArchetypeContact } from "../../../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeFinish } from "../../../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeBarrel } from "../../../../../templates/furniture/AutoMovieArchetypeBarrel";
import { BARREL_DRUMS } from "../../furniture-geometry/BARREL_DRUMS";
import { BARREL_WALLS } from "../../furniture-geometry/BARREL_WALLS";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const STEEL_DRUM_DIAMETER = 0.5715;
const KEG_DIAMETER = 0.381;
const KEG_HEIGHT = 0.6;
/** Reference empty mass of a keg, kilograms. */
const KEG_REFERENCE_MASS = 12;

const STEEL_DRUM_FINISH = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0, 0.02], [0.955, 0.02], [0.965, 0], [0.995, 0], [1, 0.006], [1, 0.016], [0.97, 0.024],
    [0.97, 0.32], [1, 0.332], [1, 0.342], [0.97, 0.354], [0.97, 0.646], [1, 0.658], [1, 0.668], [0.97, 0.68],
    [0.97, 0.976], [1, 0.984], [1, 0.994], [0.995, 1], [0.965, 1], [0.955, 0.98], [0, 0.98],
  ],
});

const KEG_FINISH = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0, 0.07], [0.72, 0.07], [0.88, 0.05], [0.92, 0], [0.98, 0], [1, 0.015], [1, 0.06], [0.95, 0.09],
    [0.95, 0.3], [1, 0.34], [0.95, 0.38], [0.95, 0.62], [1, 0.66], [0.95, 0.7],
    [0.95, 0.91], [1, 0.94], [1, 0.985], [0.98, 1], [0.92, 1], [0.88, 0.95], [0.72, 0.93], [0.2, 0.93], [0.18, 0.95], [0, 0.95],
  ],
});

/** Declare an upright drum or keg closed by two heads, with what stands in it. */
export function declareBarrelPart(params: AutoMovieArchetypeBarrel.IPartParams = {}): IAutoMoviePartAssembly {
  const { kind = "steelDrum", model, sizes, color, mass, contents, drawings, ...stated } = params;
  const isDrum = kind === "steelDrum";
  const useModel = isDrum && sizes !== "specimen";
  const chosenModel = model ?? "DWG20459";
  const stockDiameter = isDrum ? STEEL_DRUM_DIAMETER : KEG_DIAMETER;
  const stockWall = BARREL_WALLS[kind];
  const dynamicFill = contents?.filling === true;

  const q = AutoMovieArchetypeMeasure.quantity;
  const diameter: Measure = useModel
    ? (stated.diameter === undefined || typeof stated.diameter === "number" ? q("diameter") : stated.diameter)
    : (stated.diameter ?? stockDiameter);
  const height: Measure = useModel
    ? (stated.height === undefined || typeof stated.height === "number" ? q("height") : stated.height)
    : (stated.height ?? KEG_HEIGHT);
  const wall: Measure = useModel
    ? (stated.wall === undefined || typeof stated.wall === "number" ? q("wall") : stated.wall)
    : (stated.wall ?? stockWall);
  const tare: Measure = useModel ? q("mass") : (mass ?? KEG_REFERENCE_MASS);

  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const inner: Measure = AutoMovieArchetypeMeasure.difference(radius, wall);
  const hollow: Measure = AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([2, wall]));
  const steel = {
    ...AutoMovieArchetypeMatter.weighed("steel"),
    ...(color === undefined ? {} : { color }),
  };

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const bodyPorts: Record<string, ReturnType<typeof AutoMovieArchetypeLocalFrame.port>> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
  };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};

  const addTube = (
    key: string,
    matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed> & { readonly color?: string },
    outerR: Measure,
    innerR: Measure,
    tubeHeight: Measure,
    yAt: Measure,
    weight: IAutoMoviePartLeaf["element"]["weight"],
    defaultDrawing?: IAutoMoviePartLeaf["drawing"],
  ): void => {
    const id = `body-${key}`;
    const drawing = drawings?.[id] ?? defaultDrawing;
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...matter,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: outerR, inner: innerR },
            { y: tubeHeight, outer: outerR, inner: innerR },
          ],
        },
        weight,
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawing === undefined ? {} : { drawing }),
    }));
    const mount = `solid-${key}`;
    bodyPorts[mount] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([0, yAt, 0], [0, 0, 0, 1]),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", mount),
      AutoMovieArchetypePart.ref(id, "origin"),
    );
  };

  addTube(
    "wall",
    steel,
    radius,
    inner,
    height,
    0,
    { type: "allocated", share: 6 },
    kind === "keg" ? KEG_FINISH : STEEL_DRUM_FINISH,
  );
  addTube("lowerHead", steel, inner, 0, wall, 0, { type: "allocated", share: 1 });
  addTube(
    "upperHead",
    steel,
    inner,
    0,
    wall,
    AutoMovieArchetypeMeasure.difference(height, wall),
    { type: "allocated", share: 1 },
  );

  if (contents !== undefined) {
    const contentsColor = contents.color ?? color;
    const contentsMatter = {
      ...AutoMovieArchetypeMatter.weighed(contents.material ?? "polyethylene"),
      ...(contentsColor === undefined ? {} : { color: contentsColor }),
    };
    if (dynamicFill) {
      const filling = AutoMovieArchetypeFilling.part({
        room: {
          type: "tube",
          stations: [
            { y: 0, outer: inner, inner: 0 },
            { y: hollow, outer: inner, inner: 0 },
          ],
        },
        level: contents.depth === undefined ? { share: 1 } : { depth: contents.depth },
        mass: contents.mass,
        look: contentsMatter,
      });
      uses.contents = AutoMovieArchetypePart.use(filling);
      bodyPorts["solid-contents"] = AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.quaternion([0, wall, 0], [0, 0, 0, 1]),
        "support",
      );
      joins.contents = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("body", "solid-contents"),
        AutoMovieArchetypePart.ref("contents", "base"),
      );
      controls.filling = AutoMovieArchetypePart.ref("contents", "filling");
    } else {
      const depth: Measure = contents.depth ?? hollow;
      addTube(
        "contents",
        contentsMatter,
        inner,
        0,
        depth,
        wall,
        { type: "measured", kg: contents.mass },
      );
    }
  }

  const grip = (sign: 1 | -1): Site =>
    AutoMovieArchetypeContact.edge({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [AutoMovieArchetypeMeasure.product([sign, radius]), height, 0],
        [sign, 0, 0],
        [0, 0, 1],
      ),
      length: radius,
    });

  for (const [key, site] of [
    ["leftGrip", grip(1)],
    ["rightGrip", grip(-1)],
    ["top", AutoMovieArchetypeContact.round({
      frame: AutoMovieArchetypeLocalFrame.facing([0, height, 0], [0, 1, 0], [1, 0, 0]),
      radius,
    })],
  ] as const) {
    bodyPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    bodySites[key] = site;
    const ref = AutoMovieArchetypePart.ref("body", key);
    ports[key] = ref;
    sites[key] = ref;
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));

  const fixed: Partial<Record<"diameter" | "height" | "wall" | "mass" | "load" | "contentsDepth", number>> = {};
  if (useModel) {
    fixed.diameter = typeof stated.diameter === "number" ? stated.diameter : stockDiameter;
    fixed.wall = typeof stated.wall === "number" ? stated.wall : stockWall;
    if (typeof stated.height === "number") fixed.height = stated.height;
    if (mass !== undefined) fixed.mass = mass;
  }
  const hasLoad = contents !== undefined;
  const wallNum = typeof stated.wall === "number" ? stated.wall : stockWall;
  const depthNum = typeof contents?.depth === "number" ? contents.depth : undefined;
  if (depthNum !== undefined) {
    fixed.contentsDepth = depthNum;
    if (fixed.wall === undefined) fixed.wall = wallNum;
  }
  const heightConstraint = depthNum !== undefined && (useModel || typeof stated.height === "number")
    ? [
        AutoMovieArchetypeDraw.constraint<"height" | "wall" | "contentsDepth">({
          terms: { height: 1, wall: -2, contentsDepth: -1 },
          minimum: 0,
          reason: "The contents stand between the two heads.",
        }),
      ]
    : [];
  const loadLimits = hasLoad
    ? {
        load: AutoMovieArchetypeDraw.limitRange<never>(
          "kg",
          0,
          null,
          "Weighed contents.",
        ),
      }
    : {};
  if (hasLoad) fixed.load = contents.mass;

  const drumDraw = useModel
    ? AutoMovieArchetypeDraw.draw<"diameter" | "height" | "wall" | "mass" | "load" | "contentsDepth">({
        family: "steelDrum",
        units: { diameter: "m", height: "m", wall: "m", mass: "kg", load: "kg", contentsDepth: "m" },
        fixed,
        ...(hasLoad ? { limits: loadLimits } : {}),
        ...(heightConstraint.length === 0 ? {} : { constraints: heightConstraint }),
        choices: {
          model: {
            value: chosenModel,
            options: Object.fromEntries(
              Object.entries(BARREL_DRUMS.steelDrum).map(([name, row]) => {
                const figures: Partial<Record<"height" | "mass", number>> = {};
                if (fixed.height === undefined) figures.height = row.height;
                if (fixed.mass === undefined) figures.mass = row.mass;
                return [name, { figures }] as const;
              }),
            ),
          },
        },
      })
    : hasLoad || heightConstraint.length > 0
      ? AutoMovieArchetypeDraw.draw<"height" | "wall" | "contentsDepth" | "load">({
          family: kind,
          units: { height: "m", wall: "m", contentsDepth: "m", load: "kg" },
          fixed: {
            ...(typeof stated.height === "number" ? { height: stated.height } : {}),
            ...(depthNum === undefined ? {} : { wall: wallNum, contentsDepth: depthNum }),
            ...(hasLoad ? { load: contents.mass } : {}),
          },
          ...(hasLoad ? { limits: loadLimits } : {}),
          ...(heightConstraint.length === 0 ? {} : { constraints: heightConstraint }),
        })
      : undefined;

  return AutoMovieArchetypePart.assemble({
    ...(drumDraw === undefined ? {} : { draw: drumDraw }),
    base: "body",
    uses,
    joins,
    ports,
    sites,
    ...(Object.keys(controls).length === 0 ? {} : { controls }),
    rig: {
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({
        id: "mirror",
        across: "x",
        pairs: [["leftGrip", "rightGrip"]],
      })],
    },
    totalKg: contents === undefined || dynamicFill ? tare : AutoMovieArchetypeMeasure.sum([tare, contents.mass]),
  });
}
