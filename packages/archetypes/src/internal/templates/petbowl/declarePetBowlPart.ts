import { PET_BOWL_REFERENCE } from "./PET_BOWL_REFERENCE";
import { PET_BOWL_COLORS } from "./PET_BOWL_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartSurface,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypePetBowl } from "../../../templates/props/AutoMovieArchetypePetBowl";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

function matter(kind: AutoMovieArchetypeMatter.Kind, allocated: boolean, color: string, kg?: Measure) {
  if (kg !== undefined) return AutoMovieArchetypeMatter.measured({ material: kind, color, kg });
  const base = allocated ? AutoMovieArchetypeMatter.shared(kind) : AutoMovieArchetypeMatter.weighed(kind);
  return { ...base, color };
}

function site(
  xyz: readonly [Measure, Measure, Measure],
  out: readonly [number, number, number],
  along: readonly [number, number, number],
  surface: Surface["surface"],
  material: string,
): Surface {
  return { frame: { type: "facing", xyz, out, along }, surface, material };
}

/** A pet bowl, scoop or food bag composed from public turned, bar and block primitives. */
export function declarePetBowlPart(
  params: AutoMovieArchetypePetBowl.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: AutoMovieArchetypePetBowl.IReference = PET_BOWL_REFERENCE;
  const colors: typeof AutoMovieArchetypePetBowl.COLORS = PET_BOWL_COLORS;
  if (params.kind === "foodScoop") return scoop(params, reference.foodScoop, { ...colors.foodScoop, ...params.colors });
  if (params.kind === "foodBag") return bag(params, reference.foodBag, { ...colors.foodBag, ...params.colors });
  return bowl(params, reference.bowl, { ...colors.bowl, ...params.colors });
}

function mount(
  uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>>,
  joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed>>,
  sites: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>>,
  totalKg?: Measure,
  channels?: NonNullable<IAutoMoviePartAssembly["rig"]>["channels"],
): IAutoMoviePartAssembly {
  const rig = AutoMovieArchetypePart.frame({
    floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
  });
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: { rig: AutoMovieArchetypePart.use(rig), ...uses },
    joins,
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites,
    ...(channels === undefined ? {} : { rig: { channels } }),
  });
}

function bowl(
  params: AutoMovieArchetypePetBowl.IBowlPartParams,
  reference: AutoMovieArchetypePetBowl.IReference["bowl"],
  colors: Readonly<Record<"shell" | "foot", string>>,
): IAutoMoviePartAssembly {
  const baseDiameter: Measure = params.baseDiameter ?? reference.baseDiameter;
  const rimDiameter: Measure = params.rimDiameter ?? reference.rimDiameter;
  const floorDiameter: Measure = params.floorDiameter ?? reference.floorDiameter;
  const height: Measure = params.height ?? reference.height;
  const wall: Measure = params.wallThickness ?? reference.wallThickness;
  const floorThickness: Measure = params.floorThickness ?? reference.floorThickness;
  const foot: Measure = params.footHeight ?? reference.footHeight;
  const authored = params.baseDiameter !== undefined || params.rimDiameter !== undefined ||
    params.floorDiameter !== undefined || params.height !== undefined ||
    params.wallThickness !== undefined || params.floorThickness !== undefined ||
    params.footHeight !== undefined;
  const allocated = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : reference.mass);
  const baseRadius = AutoMovieArchetypeMeasure.product([0.5, baseDiameter]);
  const rimRadius = AutoMovieArchetypeMeasure.product([0.5, rimDiameter]);
  const floorY = AutoMovieArchetypeMeasure.sum([foot, floorThickness]);
  const crest = AutoMovieArchetypeMeasure.sum([rimRadius, AutoMovieArchetypeMeasure.product([0.5, wall])]);
  const shell = AutoMovieArchetypeTurned.vessel({
    matter: matter("plastic", allocated, colors.shell),
    stations: [{ y: 0, radius: baseRadius }, { y: height, radius: rimRadius }],
    wall,
    floor: floorY,
  });
  const vessel: IAutoMoviePartLeaf = {
    ...shell,
    sites: {
      ...shell.sites,
      inside: site([0, floorY, 0], [0, 1, 0], [1, 0, 0], { type: "round", radius: AutoMovieArchetypeMeasure.product([0.5, floorDiameter]) }, "plastic"),
      rimGrip: site([0, height, 0], [0, 1, 0], [1, 0, 0], { type: "round", radius: crest, thickness: wall }, "plastic"),
    },
  };
  return mount(
    { bowl: AutoMovieArchetypePart.use(vessel) },
    { bowl: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("bowl", "base")) },
    {
      rimGrip: AutoMovieArchetypePart.ref("bowl", "rimGrip"),
      inside: AutoMovieArchetypePart.ref("bowl", "inside"),
      rest: AutoMovieArchetypePart.ref("bowl", "rest"),
      mouth: AutoMovieArchetypePart.ref("bowl", "mouth"),
      edge: AutoMovieArchetypePart.ref("bowl", "edge"),
    },
    totalKg,
  );
}

function scoop(
  params: AutoMovieArchetypePetBowl.IScoopPartParams,
  reference: AutoMovieArchetypePetBowl.IReference["foodScoop"],
  colors: Readonly<Record<"cup" | "handle", string>>,
): IAutoMoviePartAssembly {
  const cupDiameter: Measure = params.cupDiameter ?? reference.cupDiameter;
  const cupBaseDiameter: Measure = params.cupBaseDiameter ?? reference.cupBaseDiameter;
  const cupDepth: Measure = params.cupDepth ?? reference.cupDepth;
  const wall: Measure = params.wallThickness ?? reference.wallThickness;
  const handleLength: Measure = params.handleLength ?? reference.handleLength;
  const handleWidth: Measure = params.handleWidth ?? reference.handleWidth;
  const handleThickness: Measure = params.handleThickness ?? reference.handleThickness;
  const authored = params.cupDiameter !== undefined || params.cupBaseDiameter !== undefined ||
    params.cupDepth !== undefined || params.wallThickness !== undefined ||
    params.handleLength !== undefined || params.handleWidth !== undefined ||
    params.handleThickness !== undefined;
  const allocated = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : reference.mass);
  const rimRadius = AutoMovieArchetypeMeasure.product([0.5, cupDiameter]);
  const baseRadius = AutoMovieArchetypeMeasure.sum([
    AutoMovieArchetypeMeasure.product([0.5, cupBaseDiameter]),
    wall,
  ]);
  const radius = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.least([handleWidth, handleThickness])]);
  const handleY = AutoMovieArchetypeMeasure.difference(cupDepth, wall);
  const handleMidZ = AutoMovieArchetypeMeasure.sum([rimRadius, AutoMovieArchetypeMeasure.product([0.5, handleLength])]);
  const cup = AutoMovieArchetypeTurned.vessel({
    matter: matter("plastic", allocated, colors.cup),
    stations: [{ y: 0, radius: baseRadius }, { y: cupDepth, radius: rimRadius }],
    wall,
    floor: wall,
  });
  const handle: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBar.between({
      matter: matter("wood", allocated, colors.handle),
      from: [0, handleY, rimRadius],
      to: [0, handleY, AutoMovieArchetypeMeasure.sum([rimRadius, handleLength])],
      radius,
    }),
    sites: {
      grip: site([0, handleY, handleMidZ], [0, 1, 0], [0, 0, 1], { type: "span", length: handleLength, radius }, "wood"),
    },
  };
  return mount(
    { cup: AutoMovieArchetypePart.use(cup), handle: AutoMovieArchetypePart.use(handle) },
    {
      cup: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("cup", "base")),
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("handle", "base")),
    },
    {
      grip: AutoMovieArchetypePart.ref("handle", "grip"),
      cup: AutoMovieArchetypePart.ref("cup", "inside"),
      rest: AutoMovieArchetypePart.ref("cup", "rest"),
      mouth: AutoMovieArchetypePart.ref("cup", "mouth"),
    },
    totalKg,
  );
}

function bag(
  params: AutoMovieArchetypePetBowl.IFoodBagPartParams,
  reference: AutoMovieArchetypePetBowl.IReference["foodBag"],
  colors: Readonly<Record<"bag" | "food", string>>,
): IAutoMoviePartAssembly {
  const bagWidth: Measure = params.bagWidth ?? reference.bagWidth;
  const bagDepth: Measure = params.bagDepth ?? reference.bagDepth;
  const bagHeight: Measure = params.bagHeight ?? reference.bagHeight;
  const wall: Measure = params.wallThickness ?? reference.wallThickness;
  const density = params.foodDensity ?? 400;
  const innerWidth = AutoMovieArchetypeMeasure.difference(bagWidth, AutoMovieArchetypeMeasure.product([2, wall]));
  const innerDepth = AutoMovieArchetypeMeasure.difference(bagDepth, AutoMovieArchetypeMeasure.product([2, wall]));
  const innerHeight = AutoMovieArchetypeMeasure.difference(bagHeight, wall);
  const fillHeight = params.filled === undefined
    ? (params.fill ?? reference.fill)
    : AutoMovieArchetypeMeasure.product([params.filled, innerHeight]);
  const foodMass = AutoMovieArchetypeMeasure.product([density, innerWidth, innerDepth, fillHeight]);
  const bagMass: Measure = params.kg ?? reference.mass;
  const kg: Measure = params.filled === undefined
    ? bagMass
    : AutoMovieArchetypeMeasure.sum([bagMass, foodMass]);
  const level = AutoMovieArchetypeMeasure.sum([wall, fillHeight]);
  const halfHeight = AutoMovieArchetypeMeasure.product([0.5, bagHeight]);
  const halfWidth = AutoMovieArchetypeMeasure.product([0.5, bagWidth]);
  const halfDepth = AutoMovieArchetypeMeasure.product([0.5, bagDepth]);
  const body: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({
      matter: AutoMovieArchetypeMatter.measured({ material: "fabric", color: colors.bag, kg }),
      width: bagWidth,
      height: bagHeight,
      depth: bagDepth,
    }),
    ...(params.sheet === undefined
      ? {}
      : { yields: { type: "sheet" as const, fabric: params.sheet.fabric, along: "y" as const, source: params.sheet.source } }),
    ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
    sites: {
      bagGrip: site([halfWidth, 0, 0], [1, 0, 0], [0, 0, 1], { type: "span", length: innerDepth, radius: wall }, "fabric"),
      mouth: site([0, halfHeight, halfDepth], [0, 1, 0], [1, 0, 0], { type: "point" }, "fabric"),
      foodTop: site([0, AutoMovieArchetypeMeasure.difference(level, halfHeight), 0], [0, 1, 0], [1, 0, 0], { type: "rectangle", width: innerWidth, depth: innerDepth }, "food"),
    },
  };
  const channels: NonNullable<IAutoMoviePartAssembly["rig"]>["channels"] = [
    { id: "filling", unit: "share", range: { least: 0, most: 1 }, rest: params.filled ?? AutoMovieArchetypeMeasure.ratio(reference.fill, bagHeight) },
    ...(params.stream === undefined ? [] : [{ id: "pouring", unit: "share" as const, range: { least: 0, most: 1 }, rest: 0 }]),
  ];
  const draw =
    params.fill === undefined && params.repose === undefined
      ? undefined
      : AutoMovieArchetypeDraw.draw<string>({
          family: "petBowl",
          units: {
            ...(params.fill === undefined
              ? {}
              : { bagHeight: "m" as const, wallThickness: "m" as const, fill: "m" as const }),
            ...(params.repose === undefined ? {} : { repose: "degrees" as const }),
          },
          fixed: {
            ...(params.fill === undefined
              ? {}
              : {
                  ...(typeof bagHeight === "number" ? { bagHeight } : {}),
                  ...(typeof wall === "number" ? { wallThickness: wall } : {}),
                  ...(typeof params.fill === "number" ? { fill: params.fill } : {}),
                }),
            ...(typeof params.repose === "number" ? { repose: params.repose } : {}),
          },
          ...(params.repose === undefined
            ? {}
            : {
                limits: {
                  repose: AutoMovieArchetypeDraw.limitAngle(
                    0,
                    90,
                    "Angle of repose lies between 0 and 90 degrees.",
                  ),
                },
              }),
          ...(params.fill === undefined
            ? {}
            : {
                constraints: [
                  AutoMovieArchetypeDraw.constraint<string>({
                    terms: { bagHeight: 1, wallThickness: -1, fill: -1 },
                    minimum: 0,
                    reason: "The food lies below the open top.",
                  }),
                ],
              }),
        });
  const asm = mount(
    { bag: AutoMovieArchetypePart.use(body) },
    { bag: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("bag", "base")) },
    {
      bagGrip: AutoMovieArchetypePart.ref("bag", "bagGrip"),
      mouth: AutoMovieArchetypePart.ref("bag", "mouth"),
      foodTop: AutoMovieArchetypePart.ref("bag", "foodTop"),
    },
    undefined,
    channels,
  );
  return draw === undefined ? asm : { ...asm, draw };
}
