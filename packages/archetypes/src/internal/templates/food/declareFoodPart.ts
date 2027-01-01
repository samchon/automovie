import { FOOD_REFERENCE } from "./FOOD_REFERENCE";
import { FOOD_SIZES } from "./FOOD_SIZES";
import { FOOD_MODELS } from "./FOOD_MODELS";
import { FOOD_COLORS } from "./FOOD_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartSurface,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeFood } from "../../../templates/props/AutoMovieArchetypeFood";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

const DRUMSTICK_MASS_KG: number = 0.13;

function matterOf(kind: AutoMovieArchetypeMatter.Kind, allocated: boolean, color: string) {
  const base = allocated
    ? AutoMovieArchetypeMatter.shared(kind)
    : AutoMovieArchetypeMatter.weighed(kind);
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

/** Food lying on the origin: bread loaf with `tear` slide, apple with stalk, or drumstick. */
export function declareFoodPart(
  params: AutoMovieArchetypeFood.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeFood.REFERENCE = FOOD_REFERENCE;
  const sizes: typeof AutoMovieArchetypeFood.SIZES = FOOD_SIZES;
  const models: typeof AutoMovieArchetypeFood.MODELS = FOOD_MODELS;
  const defaultColors: typeof AutoMovieArchetypeFood.COLORS = FOOD_COLORS;
  const kind: AutoMovieArchetypeFood.Kind = params.kind ?? "bread";
  const palette = { ...defaultColors, ...params.colors };

  if (kind === "apple") {
    const modelName = params.model ?? "medium";
    const appleRef = models.apple[modelName];
    const diameter: Measure = params.diameter ?? appleRef.diameter;
    const stalkLength: Measure = params.stalkLength ?? sizes.apple.stalkLength;
    const stalkDiameter: Measure = params.stalkDiameter ?? sizes.apple.stalkDiameter;
    const authored: boolean =
      params.diameter !== undefined ||
      params.stalkLength !== undefined ||
      params.stalkDiameter !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : appleRef.mass);
    const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, diameter]);
    const stalkRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, stalkDiameter]);
    const flesh: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeTurned.ball({
        matter: matterOf("food", allocated, palette.apple),
        radius,
      }),
      sites: {
        grip: site([0, radius, 0], [-1, 0, 0], [0, 1, 0], { type: "span", length: radius, radius }, "food"),
        bite: site([0, radius, radius], [0, 0, 1], [1, 0, 0], { type: "point" }, "food"),
      },
    };
    const stalk: IAutoMoviePartLeaf = AutoMovieArchetypeBar.straight({
      matter: matterOf("wood", allocated, palette.stalk),
      length: stalkLength,
      radius: stalkRadius,
    });
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      stalkMount: { accepts: "support", frame: { type: "facing", xyz: [0, diameter, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        flesh: AutoMovieArchetypePart.use(flesh),
        stalk: AutoMovieArchetypePart.use(stalk),
      },
      joins: {
        flesh: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("flesh", "base")),
        stalk: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "stalkMount"), AutoMovieArchetypePart.ref("stalk", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      sites: {
        grip: AutoMovieArchetypePart.ref("flesh", "grip"),
        bite: AutoMovieArchetypePart.ref("flesh", "bite"),
      },
    });
  }

  if (kind === "drumstick") {
    const length: Measure = params.length ?? reference.drumstick.length;
    const diameter: Measure = params.diameter ?? reference.drumstick.diameter;
    const knuckleLength: Measure = params.knuckleLength ?? sizes.drumstick.knuckleLength;
    const knuckleDiameter: Measure = params.knuckleDiameter ?? sizes.drumstick.knuckleDiameter;
    const authored: boolean =
      params.length !== undefined ||
      params.diameter !== undefined ||
      params.knuckleLength !== undefined ||
      params.knuckleDiameter !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : DRUMSTICK_MASS_KG);
    const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, diameter]);
    const bone: Measure = AutoMovieArchetypeMeasure.product([0.5, knuckleDiameter]);
    const endX: Measure = AutoMovieArchetypeMeasure.product([-0.5, length]);
    const meatLength: Measure = AutoMovieArchetypeMeasure.difference(length, knuckleLength);
    const knuckleStart: Measure = AutoMovieArchetypeMeasure.sum([endX, meatLength]);
    const meat: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeTurned.solid({
        matter: matterOf("food", allocated, palette.drumstick),
        stations: [
          { y: 0, radius: AutoMovieArchetypeMeasure.product([0.5, radius]) },
          { y: AutoMovieArchetypeMeasure.product([0.12, meatLength]), radius: AutoMovieArchetypeMeasure.product([0.86, radius]) },
          { y: AutoMovieArchetypeMeasure.product([0.33, meatLength]), radius },
          { y: AutoMovieArchetypeMeasure.product([0.65, meatLength]), radius: AutoMovieArchetypeMeasure.product([0.84, radius]) },
          { y: meatLength, radius: bone },
        ],
      }),
      sites: {
        bite: site([0, 0, 0], [0, -1, 0], [1, 0, 0], { type: "point" }, "food"),
      },
    };
    const knuckle: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBar.straight({
        matter: matterOf("food", allocated, palette.knuckle),
        length: knuckleLength,
        radius: bone,
      }),
      sites: {
        grip: site(
          [0, AutoMovieArchetypeMeasure.product([0.5, knuckleLength]), 0],
          [0, 0, 1],
          [0, 1, 0],
          { type: "span", length: knuckleLength, radius: bone },
          "food",
        ),
      },
    };
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      meatMount: { accepts: "support", frame: { type: "facing", xyz: [endX, radius, 0], out: [1, 0, 0], along: [0, 1, 0] } },
      knuckleMount: { accepts: "support", frame: { type: "facing", xyz: [knuckleStart, radius, 0], out: [1, 0, 0], along: [0, 1, 0] } },
    });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        meat: AutoMovieArchetypePart.use(meat),
        knuckle: AutoMovieArchetypePart.use(knuckle),
      },
      joins: {
        meat: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "meatMount"), AutoMovieArchetypePart.ref("meat", "base")),
        knuckle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "knuckleMount"), AutoMovieArchetypePart.ref("knuckle", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      sites: {
        grip: AutoMovieArchetypePart.ref("knuckle", "grip"),
        bite: AutoMovieArchetypePart.ref("meat", "bite"),
      },
    });
  }

  // Bread loaf in two halves along X with `tear` slide.
  const length: Measure = params.length ?? reference.bread.length;
  const width: Measure = params.width ?? reference.bread.width;
  const height: Measure = params.height ?? reference.bread.height;
  const tearTravel: Measure = params.tearTravel ?? reference.bread.tearTravel;
  const authored: boolean =
    params.length !== undefined || params.width !== undefined || params.height !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : reference.bread.mass);
  const half: Measure = AutoMovieArchetypeMeasure.product([0.5, length]);
  const quarter: Measure = AutoMovieArchetypeMeasure.product([0.25, length]);
  const halfHeight: Measure = AutoMovieArchetypeMeasure.product([0.5, height]);
  const negQuarter: Measure = AutoMovieArchetypeMeasure.product([-0.25, length]);
  const negHalf: Measure = AutoMovieArchetypeMeasure.product([-0.5, half]);
  const siteW: Measure = AutoMovieArchetypeMeasure.product([0.8, width]);
  const siteD: Measure = AutoMovieArchetypeMeasure.product([0.5, half]);

  const halfLoaf = (extraSites: Readonly<Record<string, Surface>>, tearPort?: boolean): IAutoMoviePartLeaf => {
    const block: IAutoMoviePartLeaf = AutoMovieArchetypeBlock.part({
      matter: matterOf("food", allocated, palette.bread),
      width: half,
      height,
      depth: width,
      drawing: AutoMovieArchetypeFinish.eased({ edge: 0.12 }),
    });
    return {
      ...block,
      ports: {
        ...block.ports,
        ...(tearPort
          ? { tear: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [1, 0, 0], along: [0, 1, 0] } } }
          : {}),
      },
      sites: extraSites,
    };
  };

  const leftHalf: IAutoMoviePartLeaf = halfLoaf({
    supportGrip: site([0, halfHeight, 0], [0, 1, 0], [0, 0, 1], { type: "rectangle", width: siteW, depth: siteD }, "food"),
    grip: site([quarter, halfHeight, 0], [0, 1, 0], [0, 0, 1], { type: "rectangle", width: siteW, depth: siteD }, "food"),
    bite: site([negHalf, 0, 0], [-1, 0, 0], [0, 1, 0], { type: "point" }, "food"),
  });
  const rightHalf: IAutoMoviePartLeaf = halfLoaf(
    {
      tearGrip: site([0, halfHeight, 0], [0, 1, 0], [0, 0, 1], { type: "rectangle", width: siteW, depth: siteD }, "food"),
    },
    true,
  );
  const rig = AutoMovieArchetypePart.frame({
    floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    leftMount: { accepts: "support", frame: { type: "facing", xyz: [negQuarter, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    tearMount: { accepts: "support", frame: { type: "facing", xyz: [quarter, halfHeight, 0], out: [1, 0, 0], along: [0, 1, 0] } },
  });
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      half: AutoMovieArchetypePart.use(leftHalf),
      torn: AutoMovieArchetypePart.use(rightHalf),
    },
    joins: {
      half: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "leftMount"), AutoMovieArchetypePart.ref("half", "base")),
      tear: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("rig", "tearMount"), AutoMovieArchetypePart.ref("torn", "tear"), [0, tearTravel]),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    controls: { tear: { joint: "tear" } },
    sites: {
      grip: AutoMovieArchetypePart.ref("half", "grip"),
      supportGrip: AutoMovieArchetypePart.ref("half", "supportGrip"),
      tearGrip: AutoMovieArchetypePart.ref("torn", "tearGrip"),
      bite: AutoMovieArchetypePart.ref("half", "bite"),
    },
  });
}
