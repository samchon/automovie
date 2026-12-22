import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { BAG_BANDS } from "../handheld-accessories/BAG_BANDS";
import { BAG_HANDLE } from "./BAG_HANDLE";
import { BAG_MODELS } from "./BAG_MODELS";
import { BAG_PULLS } from "./BAG_PULLS";
import { BAG_UNITS } from "./BAG_UNITS";
import { BAG_WALL } from "./BAG_WALL";

type Dimension = AutoMovieArchetypeBag.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

/** What a bag has besides its body. */
type Fittings = Required<
  Pick<
    IAutoMovieModelDeclaration<AutoMovieArchetypeBag.Affordance, Dimension>,
    "parts" | "connections" | "joints" | "sites"
  >
>;

const WEBBING: string = "#5a4630";
const SIDES = [
  { id: "left", out: 1 },
  { id: "right", out: -1 },
] as const;
const COLORS: Readonly<Record<AutoMovieArchetypeBag.Kind, string>> = {
  tote: "#b08d57",
  backpack: "#b08d57",
  suitcase: "#3d4a5c",
  briefcase: "#3d4a5c",
  toolbox: "#c8a020",
  handbag: "#b08d57",
  duffel: "#b08d57",
};

/** A retracted pull bar above a suitcase's top, and in from its back, metres. */
const PULL_RISE: number = 0.02;
const PULL_INSET: number = 0.03;

const dim = (
  dimension: Dimension,
): IAutoMovieModelDeclaration.IQuantity<Dimension> => ({ dimension });

const scaled = (
  value: Quantity,
  factor: number,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> => ({
  operator: "*",
  left: value,
  right: factor,
});

const added = (
  left: Quantity,
  right: Quantity,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> => ({
  operator: "+",
  left,
  right,
});

const subtracted = (
  left: Quantity,
  right: Quantity,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> => ({
  operator: "-",
  left,
  right,
});

const positiveLimit = (
  unit: "m" | "kg",
  source: string,
): IAutoMovieModelLimit<Dimension> => ({
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit,
  source,
});

/** A bag, case or toolbox with the handles and straps it is carried by. */
export function createBagArchetype(
  params: AutoMovieArchetypeBag.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBag.Affordance, Dimension> {
  const { kind } = params;
  const zip = "zip" in params ? params.zip : undefined;
  const fittings: Fittings = join(
    declareFittings(kind),
    ...(params.kind === "suitcase" && params.hoist === true
      ? [declareBagHoist()]
      : []),
    ...(params.kind === "suitcase" && params.wheels !== undefined
      ? [declareBagWheels()]
      : []),
    ...(zip === undefined ? [] : [declareBagZip()]),
    ...(params.kind === "backpack" && params.wear === true
      ? [declareBagWear()]
      : []),
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name: kind,
    draw: drawBag(params, seed),
    parts: [
      {
        id: "body",
        shape: {
          type: "box",
          width: dim("width"),
          height: kind === "tote" ? BAG_WALL : dim("height"),
          depth: dim("depth"),
        },
        color: COLORS[kind],
      },
      ...fittings.parts,
    ],
    connections: [
      { parent: { part: null }, child: { part: "body", align: { y: "min" } } },
      ...fittings.connections,
    ],
    joints: fittings.joints,
    sites: fittings.sites,
    physics: {
      mass: added(dim("mass"), dim("load")),
      material: "composite",
      acoustic:
        kind === "toolbox" ? "metal" : kind === "suitcase" ? "plastic" : "soft",
    },
  };
}

function drawBag(
  params: AutoMovieArchetypeBag.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const fixed: Partial<Record<Dimension, number>> = {
    load: params.load ?? 0,
  };
  if (params.width !== undefined) fixed.width = params.width;
  if (params.height !== undefined) fixed.height = params.height;
  if (params.depth !== undefined) fixed.depth = params.depth;
  if (params.handleDrop !== undefined) fixed.handleDrop = params.handleDrop;
  if (params.strapDrop !== undefined) fixed.strapDrop = params.strapDrop;
  if (params.pullHeight !== undefined) fixed.pullHeight = params.pullHeight;
  if (params.handleDiameter !== undefined)
    fixed.handleDiameter = params.handleDiameter;
  if (params.mass !== undefined) fixed.mass = params.mass;
  const wheels = params.kind === "suitcase" ? params.wheels : undefined;
  if (wheels !== undefined) {
    fixed.wheelDiameter = wheels.diameter;
    fixed.wheelWidth = wheels.width;
  }
  const zip = "zip" in params ? params.zip : undefined;
  if (zip !== undefined) fixed.zipPullLength = zip.pullLength;

  const option = (
    kind: AutoMovieArchetypeBag.Kind,
  ): IAutoMovieModelOption<Dimension> => {
    const models = BAG_MODELS[kind];
    const pulls = BAG_PULLS[kind];
    const choices: Record<
      string,
      {
        value: string | undefined;
        options: Record<string, { figures: AutoMovieArchetypeBag.Figures }>;
      }
    > = {};
    if (models !== undefined) {
      choices.model = {
        value: params.model ?? (seed === undefined ? "lufthansa" : undefined),
        options: Object.fromEntries(
          Object.entries(models).map(([model, figures]) => [
            model,
            { figures },
          ]),
        ),
      };
    } else if (params.model !== undefined) {
      choices.model = { value: params.model, options: {} };
    }
    if (pulls !== undefined) {
      choices.pull = {
        value: params.pull ?? (seed === undefined ? "pull100" : undefined),
        options: Object.fromEntries(
          Object.entries(pulls).map(([pull, figures]) => [pull, { figures }]),
        ),
      };
    } else if (params.pull !== undefined) {
      choices.pull = { value: params.pull, options: {} };
    }

    const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
      handleDiameter: positiveLimit("m", `Author-supplied ${kind} handle diameter`),
      mass: positiveLimit("kg", `Author-supplied ${kind} empty mass`),
    };
    if (
      kind === "tote" ||
      kind === "backpack" ||
      kind === "briefcase" ||
      kind === "duffel"
    ) {
      limits.width = positiveLimit("m", `Author-supplied ${kind} width`);
      limits.height = positiveLimit("m", `Author-supplied ${kind} height`);
      limits.depth = positiveLimit("m", `Author-supplied ${kind} depth`);
    }
    if (kind === "tote" || kind === "handbag") {
      limits.handleDrop = positiveLimit("m", `Author-supplied ${kind} handle drop`);
    }
    if (kind === "tote") {
      limits.strapDrop = positiveLimit("m", "Author-supplied tote strap drop");
    }

    if (wheels !== undefined) {
      limits.wheelDiameter = positiveLimit("m", "Author-supplied wheel diameter");
      limits.wheelWidth = positiveLimit("m", "Author-supplied wheel width");
    }
    if (zip !== undefined) {
      limits.zipPullLength = positiveLimit("m", "Author-supplied pull length");
    }

    return {
      bands: BAG_BANDS[kind],
      limits,
      ...(Object.keys(choices).length > 0 ? { choices } : {}),
    };
  };

  return {
    family: "bag",
    units: BAG_UNITS,
    seed,
    fixed,
    ...(wheels === undefined
      ? {}
      : {
          constraints: [
            {
              terms: { width: 1, wheelWidth: -3 },
              minimum: 0,
              reason: "The two wheels stand apart under the case's back.",
            },
          ],
        }),
    choices: {
      kind: {
        value: params.kind,
        options: {
          tote: option("tote"),
          backpack: option("backpack"),
          suitcase: option("suitcase"),
          briefcase: option("briefcase"),
          toolbox: option("toolbox"),
          handbag: option("handbag"),
          duffel: option("duffel"),
        },
      },
    },
  };
}

function declareFittings(kind: AutoMovieArchetypeBag.Kind): Fittings {
  const bar: Quantity = scaled(dim("handleDiameter"), 0.5);
  const grip: Fittings = declareCarry(
    "handle",
    added(BAG_HANDLE.clearance, bar),
    BAG_HANDLE.length,
    bar,
  );
  switch (kind) {
    case "tote":
      return join(
        declareToteWalls(),
        declareCarry("handle", dim("handleDrop"), scaled(dim("width"), 0.4), bar),
        declareCarry("strap", dim("strapDrop"), scaled(dim("width"), 0.3), bar),
      );
    case "backpack":
      return join(
        declareCarry("handle", 0.03, 0.08, bar),
        declareShoulderStraps(bar),
      );
    case "handbag":
      return declareCarry(
        "handle",
        subtracted(dim("handleDrop"), bar),
        BAG_HANDLE.length,
        bar,
      );
    case "suitcase":
      return join(grip, declarePull(bar));
    case "briefcase":
    case "duffel":
    case "toolbox":
    default:
      return grip;
  }
}

/**
 * A suitcase's two hoisting handles: the top one, where the carry handle is,
 * and a second bar standing off the left (`+X`) face.
 */
function declareBagHoist(): Fittings {
  const radius: Quantity = scaled(dim("handleDiameter"), 0.5);
  const stand: Quantity = added(
    scaled(dim("width"), 0.5),
    added(BAG_HANDLE.clearance, radius),
  );
  const low: Quantity = subtracted(
    scaled(dim("height"), 0.5),
    BAG_HANDLE.length / 2,
  );
  const high: Quantity = added(
    scaled(dim("height"), 0.5),
    BAG_HANDLE.length / 2,
  );
  return {
    parts: [
      {
        id: "side-handle",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: stand, y: low } },
          to: { part: null, offset: { x: stand, y: high } },
        },
        color: WEBBING,
      },
      ...[
        { id: "low", y: low },
        { id: "high", y: high },
      ].map(
        (
          end,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: `side-handle-riser-${end.id}`,
          shape: {
            type: "strut",
            radius: scaled(radius, 0.5),
            from: {
              part: null,
              offset: { x: scaled(dim("width"), 0.5), y: end.y },
            },
            to: { part: null, offset: { x: stand, y: end.y } },
          },
          color: WEBBING,
        }),
      ),
    ],
    connections: [],
    joints: [],
    sites: [
      {
        id: "topHandle",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power",
        aperture: dim("handleDiameter"),
        length: BAG_HANDLE.length,
      },
      {
        id: "sideHandle",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "side-handle",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: dim("handleDiameter"),
        length: BAG_HANDLE.length,
      },
    ],
  };
}

/** Two wheels standing behind the back face, each spinning on its axle. */
function declareBagWheels(): Fittings {
  const radius: Quantity = scaled(dim("wheelDiameter"), 0.5);
  const width: Quantity = dim("wheelWidth");
  const back: Quantity = scaled(dim("depth"), -0.5);
  const z: Quantity = subtracted(back, radius);
  const wheels = [
    { id: "wheel-left", joint: "wheelSpinLeft", sign: 1 },
    { id: "wheel-right", joint: "wheelSpinRight", sign: -1 },
  ] as const;
  const center = (sign: number): Quantity =>
    scaled(subtracted(scaled(dim("width"), 0.5), width), sign);
  return {
    parts: wheels.flatMap(
      (
        wheel,
      ): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelElement,
        Dimension
      >[] => [
        {
          id: wheel.id,
          shape: {
            type: "strut",
            radius,
            from: {
              part: null,
              offset: {
                x: subtracted(center(wheel.sign), scaled(width, 0.5)),
                y: radius,
                z,
              },
            },
            to: {
              part: null,
              offset: {
                x: added(center(wheel.sign), scaled(width, 0.5)),
                y: radius,
                z,
              },
            },
          },
          color: "#22262b",
        },
        {
          id: `${wheel.id}-axle`,
          shape: {
            type: "strut",
            radius: 0.004,
            from: {
              part: null,
              offset: { x: center(wheel.sign), y: radius, z: back },
            },
            to: {
              part: null,
              offset: { x: center(wheel.sign), y: radius, z },
            },
          },
          color: "#8a8d91",
        },
      ],
    ),
    connections: [],
    joints: wheels.map(
      (
        wheel,
      ): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelJoint<AutoMovieArchetypeBag.Affordance>,
        Dimension
      > => ({
        id: wheel.joint,
        kind: "wheel",
        at: {
          part: null,
          offset: { x: center(wheel.sign), y: radius, z },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: 360,
        carries: [wheel.id],
        rides: null,
      }),
    ),
    sites: [],
  };
}

/** A zip track along the top, its pull sliding from one end to the other. */
function declareBagZip(): Fittings {
  const radius: number = 0.003;
  const end: Quantity = scaled(dim("width"), 0.4);
  const start: Quantity = scaled(end, -1);
  const y: Quantity = dim("height");
  const z: Quantity = scaled(dim("depth"), 0.3);
  const lift: Quantity = added(y, 2 * radius);
  return {
    parts: [
      {
        id: "zip-track",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: start, y, z } },
          to: { part: null, offset: { x: end, y, z } },
        },
        color: "#22262b",
      },
      {
        id: "zip-pull",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: start, y: lift, z } },
          to: {
            part: null,
            offset: { x: start, y: lift, z: added(z, dim("zipPullLength")) },
          },
        },
        color: "#8a8d91",
      },
    ],
    connections: [],
    joints: [
      {
        id: "zipSlide",
        kind: "slider",
        at: {
          part: null,
          offset: { x: start, y: lift, z },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: scaled(dim("width"), 0.8),
        carries: ["zip-pull"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "zipTrack",
        kind: "bar",
        symmetry: "none",
        at: { part: null, offset: { x: start, y, z } },
        to: { part: null, offset: { x: end, y, z } },
        rides: null,
      },
      {
        id: "zipPull",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "zip-pull",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: 2 * radius,
        length: dim("zipPullLength"),
      },
    ],
  };
}

/**
 * The places a backpack is worn at: the back panel and a loop at the top of
 * each shoulder strap, the wearer facing `-Z`.
 */
function declareBagWear(): Fittings {
  const radius: Quantity = scaled(dim("handleDiameter"), 0.5);
  const high: Quantity = scaled(dim("height"), 0.95);
  const behind: Quantity = scaled(radius, -1);
  return {
    parts: [],
    connections: [],
    joints: [],
    sites: [
      {
        id: "wearBack",
        kind: "surface",
        at: {
          part: "body",
          align: { z: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: -1, y: 0, z: 0 } },
        },
        width: dim("width"),
        depth: dim("height"),
      },
      ...[
        { id: "leftShoulderLoop" as const, x: scaled(dim("width"), -0.25) },
        { id: "rightShoulderLoop" as const, x: scaled(dim("width"), 0.25) },
      ].map(
        (
          loop,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<AutoMovieArchetypeBag.Affordance>,
          Dimension
        > => ({
          id: loop.id,
          kind: "hook",
          symmetry: "none",
          at: {
            part: "body",
            align: { y: "min", z: "min" },
            offset: { x: loop.x, y: high, z: behind },
            axes: "model",
            facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
          },
          aperture: dim("handleDiameter"),
        }),
      ),
    ],
  };
}

function join(...fittings: readonly Fittings[]): Fittings {
  return {
    parts: fittings.flatMap((each) => each.parts),
    connections: fittings.flatMap((each) => each.connections),
    joints: fittings.flatMap((each) => each.joints),
    sites: fittings.flatMap((each) => each.sites),
  };
}

/** A bar across the top, `rise` above it, on a riser at each end. */
function declareCarry(
  id: "handle" | "strap",
  rise: Quantity,
  span: Quantity,
  radius: Quantity,
): Fittings {
  const top: Quantity = added(dim("height"), rise);
  const half: Quantity = scaled(span, 0.5);
  return {
    parts: [
      {
        id,
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: scaled(half, -1), y: top } },
          to: { part: null, offset: { x: half, y: top } },
        },
        color: WEBBING,
      },
      ...SIDES.map(
        (
          side,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: `${id}-riser-${side.id}`,
          shape: {
            type: "strut",
            radius: scaled(radius, 0.5),
            from: {
              part: null,
              offset: { x: scaled(half, side.out), y: dim("height") },
            },
            to: {
              part: null,
              offset: { x: scaled(half, side.out), y: top },
            },
          },
          color: WEBBING,
        }),
      ),
    ],
    connections: [],
    joints: [],
    sites: [
      {
        id,
        kind: "handle",
        symmetry: "round",
        at: {
          part: id,
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: id === "strap" ? "hook" : "power",
        aperture: dim("handleDiameter"),
        length: span,
      },
    ],
  };
}

/** An open tote's four walls on its bottom, its opening and its inside. */
function declareToteWalls(): Fittings {
  const walls = [
    { id: "wall-front", edge: { z: "max" } },
    { id: "wall-back", edge: { z: "min" } },
    { id: "wall-left", edge: { x: "max" } },
    { id: "wall-right", edge: { x: "min" } },
  ] as const;
  const tall: Quantity = subtracted(dim("height"), BAG_WALL);
  const span: Quantity = subtracted(dim("width"), 2 * BAG_WALL);
  const reach: Quantity = subtracted(dim("depth"), 2 * BAG_WALL);
  return {
    parts: walls.map(
      (
        wall,
      ): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelElement,
        Dimension
      > => ({
        id: wall.id,
        shape: {
          type: "box",
          width: "z" in wall.edge ? dim("width") : BAG_WALL,
          height: tall,
          depth: "z" in wall.edge ? BAG_WALL : reach,
        },
        color: COLORS.tote,
      }),
    ),
    connections: walls.map(
      (
        wall,
      ): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelConnection,
        Dimension
      > => ({
        parent: { part: "body", align: { ...wall.edge, y: "max" } },
        child: { part: wall.id, align: { ...wall.edge, y: "min" } },
      }),
    ),
    joints: [],
    sites: [
      {
        id: "opening",
        kind: "aperture",
        at: {
          part: null,
          offset: { y: dim("height") },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: span,
        height: reach,
      },
      {
        id: "inside",
        kind: "surface",
        at: { part: "body", align: { y: "max" } },
        width: span,
        depth: reach,
      },
    ],
  };
}

/**
 * A backpack's two straps up its back. The wearer faces `-Z`, so the wearer's
 * left is `-X`.
 */
function declareShoulderStraps(radius: Quantity): Fittings {
  const straps = [
    { id: "strap-left", site: "leftStrap", x: scaled(dim("width"), -0.25) },
    { id: "strap-right", site: "rightStrap", x: scaled(dim("width"), 0.25) },
  ] as const;
  const low: Quantity = scaled(dim("height"), 0.15);
  const high: Quantity = scaled(dim("height"), 0.95);
  const behind: Quantity = scaled(radius, -1);
  return {
    parts: straps.map(
      (
        strap,
      ): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelElement,
        Dimension
      > => {
        const back = {
          part: "body",
          align: { y: "min", z: "min" },
        } as const;
        return {
          id: strap.id,
          shape: {
            type: "strut",
            radius,
            from: {
              ...back,
              offset: { x: strap.x, y: low, z: behind },
            },
            to: {
              ...back,
              offset: { x: strap.x, y: high, z: behind },
            },
          },
          color: WEBBING,
        };
      },
    ),
    connections: [],
    joints: [],
    sites: straps.map(
      (
        strap,
      ): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelSite<AutoMovieArchetypeBag.Affordance>,
        Dimension
      > => ({
        id: strap.site,
        kind: "handle",
        symmetry: "none",
        at: {
          part: strap.id,
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "hook",
        aperture: dim("handleDiameter"),
        length: scaled(dim("height"), 0.8),
      }),
    ),
  };
}

/** A suitcase's pull bar on two posts that slide up out of its back. */
function declarePull(radius: Quantity): Fittings {
  const back = { part: "body", align: { y: "max", z: "min" } } as const;
  const travel: Quantity = subtracted(
    dim("pullHeight"),
    added(dim("height"), PULL_RISE),
  );
  const offset = { y: PULL_RISE, z: PULL_INSET };
  const half: Quantity = scaled(dim("width"), 0.2);
  const foot: Quantity = subtracted(PULL_RISE, travel);
  return {
    parts: [
      {
        id: "pull",
        shape: {
          type: "strut",
          radius,
          from: { ...back, offset: { ...offset, x: scaled(half, -1) } },
          to: { ...back, offset: { ...offset, x: half } },
        },
        color: "#22262b",
      },
      ...SIDES.map(
        (
          side,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: `pull-post-${side.id}`,
          shape: {
            type: "strut",
            radius: 0.008,
            from: {
              ...back,
              offset: {
                x: scaled(half, side.out),
                y: foot,
                z: PULL_INSET,
              },
            },
            to: {
              ...back,
              offset: { ...offset, x: scaled(half, side.out) },
            },
          },
          color: "#8a8d91",
        }),
      ),
    ],
    connections: [],
    joints: [
      {
        id: "telescope",
        kind: "slider",
        at: {
          ...back,
          offset,
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel,
        carries: ["pull", "pull-post-left", "pull-post-right"],
      },
    ],
    sites: [
      {
        id: "pull",
        kind: "bar",
        symmetry: "none",
        at: {
          part: "pull",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power",
        aperture: dim("handleDiameter"),
        length: scaled(dim("width"), 0.4),
      },
    ],
  };
}
