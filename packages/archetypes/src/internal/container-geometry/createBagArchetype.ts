import type {
  IAutoMovieModelConnection,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BAG_BANDS } from "../handheld-accessories/BAG_BANDS";
import { sheetOf } from "../yielding-parts/sheetOf";
import { BAG_FORK } from "./BAG_FORK";
import { BAG_HANDLE } from "./BAG_HANDLE";
import { BAG_MODELS } from "./BAG_MODELS";
import { BAG_PULLS } from "./BAG_PULLS";
import { BAG_UNITS } from "./BAG_UNITS";
import { BAG_WALL } from "./BAG_WALL";
import type { IBagFittings } from "./IBagFittings";
import { declareBagWheels } from "./declareBagWheels";
import { declareBagZip } from "./declareBagZip";
import { declareTotePocket } from "./declareTotePocket";

type Dimension = AutoMovieArchetypeBag.Dimension;
type Quantity = IAutoMovieModelDeclaration.IBind<number, Dimension>;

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

const dim = quantity<Dimension>;

/** A bag, case or toolbox with the handles and straps it is carried by. */
export function createBagArchetype(
  params: AutoMovieArchetypeBag.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBag.Affordance, Dimension> {
  const { kind } = params;
  const { zip } = params;
  const fittings: IBagFittings = join(
    declareFittings(params),
    ...(params.kind === "suitcase" && params.hoist === true
      ? [declareBagHoist()]
      : []),
    ...(params.kind === "suitcase" && params.wheels !== undefined
      ? [declareBagWheels()]
      : []),
    ...(zip === undefined
      ? []
      : [kind === "tote" ? declareTotePocket() : declareBagZip()]),
    ...(params.kind === "backpack" && params.wear !== undefined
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
      mass: params.load === undefined ? dim("mass") : sum(dim("mass"), dim("load")),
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
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.load !== undefined) fixed.load = params.load;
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
  const wear = params.kind === "backpack" ? params.wear : undefined;
  if (wear !== undefined) fixed.strapClearance = wear.strapClearance;
  const { zip } = params;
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
        value: params.model,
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
        value: params.pull,
        options: Object.fromEntries(
          Object.entries(pulls).map(([pull, figures]) => [pull, { figures }]),
        ),
      };
    } else if (params.pull !== undefined) {
      choices.pull = { value: params.pull, options: {} };
    }

    const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
      handleDiameter: authoredLimit("m", `Author-supplied ${kind} handle diameter`),
      mass: authoredLimit("kg", `Author-supplied ${kind} empty mass`),
    };
    if (
      kind === "tote" ||
      kind === "backpack" ||
      kind === "briefcase" ||
      kind === "duffel"
    ) {
      limits.width = authoredLimit("m", `Author-supplied ${kind} width`);
      limits.height = authoredLimit("m", `Author-supplied ${kind} height`);
      limits.depth = authoredLimit("m", `Author-supplied ${kind} depth`);
    }
    if (kind === "tote" || kind === "handbag") {
      limits.handleDrop = authoredLimit("m", `Author-supplied ${kind} handle drop`);
    }
    if (kind === "tote") {
      limits.strapDrop = authoredLimit("m", "Author-supplied tote strap drop");
    }

    if (wheels !== undefined) {
      limits.wheelDiameter = authoredLimit("m", "Author-supplied wheel diameter");
      limits.wheelWidth = authoredLimit("m", "Author-supplied wheel width");
    }
    if (wear !== undefined) {
      limits.strapClearance = authoredLimit("m", "Author-supplied strap clearance");
    }
    if (zip !== undefined) {
      limits.zipPullLength = authoredLimit("m", "Author-supplied pull length");
    }

    const { load, ...sizes } = BAG_BANDS[kind];
    return {
      // An empty bag has no load to draw.
      bands: params.load === undefined ? sizes : { ...sizes, load },
      limits,
      ...(Object.keys(choices).length > 0 ? { choices } : {}),
    };
  };

  return {
    family: "bag",
    units: BAG_UNITS,
    seed,
    fixed,
    constraints: constrainBag(params),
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

/** What the sizes of a tote's walls, a case's wheels and a zip's pull must leave. */
function constrainBag(
  params: AutoMovieArchetypeBag.IParams,
): IAutoMovieModelConstraint<Dimension>[] {
  const constraints: IAutoMovieModelConstraint<Dimension>[] = [];
  if (params.kind === "tote")
    constraints.push(
      {
        terms: { height: 1 },
        minimum: 2 * BAG_WALL,
        reason: "The tote's walls rise above its bottom.",
      },
      {
        terms: { width: 1 },
        minimum: 4 * BAG_WALL,
        reason: "The tote's side walls stand apart.",
      },
      {
        terms: { depth: 1 },
        minimum: 4 * BAG_WALL,
        reason: "The tote's front and back walls stand apart.",
      },
    );
  if (params.kind === "suitcase" && params.wheels !== undefined)
    constraints.push({
      // Each wheel's middle stands one width in from the case's side, and its
      // fork reaches further in.
      terms: { width: 1, wheelWidth: -2 * (1 + BAG_FORK.gap + BAG_FORK.arm) },
      minimum: 0.01,
      reason: "The two wheels stand apart under the case's back.",
    });
  if (params.zip !== undefined)
    constraints.push(
      params.kind === "tote"
        ? {
            terms: { height: 0.35, zipPullLength: -1 },
            minimum: 0,
            reason: "The pull tab hangs on the pocket.",
          }
        : {
            terms: { depth: 0.2, zipPullLength: -1 },
            minimum: 0,
            reason: "The pull tab lies on the bag's top.",
          },
    );
  return constraints;
}

function declareFittings(params: AutoMovieArchetypeBag.IParams): IBagFittings {
  const bar: Quantity = scaled(0.5, dim("handleDiameter"));
  const grip: IBagFittings = declareCarry(
    "handle",
    sum(BAG_HANDLE.clearance, bar),
    BAG_HANDLE.length,
    bar,
  );
  switch (params.kind) {
    case "tote":
      return join(
        declareToteWalls(params.sheet),
        declareCarry("handle", dim("handleDrop"), scaled(0.4, dim("width")), bar),
        declareCarry("strap", dim("strapDrop"), scaled(0.3, dim("width")), bar),
      );
    case "backpack":
      return join(
        declareCarry("handle", 0.03, 0.08, bar),
        declareShoulderStraps(
          bar,
          params.wear === undefined ? undefined : dim("strapClearance"),
        ),
      );
    case "handbag":
      return declareCarry(
        "handle",
        difference(dim("handleDrop"), bar),
        BAG_HANDLE.length,
        bar,
      );
    case "suitcase":
      return join(grip, declarePull(bar));
    case "briefcase":
    case "duffel":
    case "toolbox":
      return grip;
  }
}

/**
 * A suitcase's two hoisting handles: the top one, where the carry handle is,
 * and a second bar standing off the left (`+X`) face.
 */
function declareBagHoist(): IBagFittings {
  const radius: Quantity = scaled(0.5, dim("handleDiameter"));
  const stand: Quantity = sum(
    scaled(0.5, dim("width")),
    sum(BAG_HANDLE.clearance, radius),
  );
  const low: Quantity = difference(
    scaled(0.5, dim("height")),
    BAG_HANDLE.length / 2,
  );
  const high: Quantity = sum(
    scaled(0.5, dim("height")),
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
            radius: scaled(0.5, radius),
            from: {
              part: null,
              offset: { x: scaled(0.5, dim("width")), y: end.y },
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

/**
 * The places a backpack is worn at: the back panel, a loop at the top of each
 * shoulder strap and the opening an arm passes between the strap and the panel,
 * the wearer facing `-Z`. An arm goes through each opening away from the bag's
 * middle.
 */
function declareBagWear(): IBagFittings {
  const radius: Quantity = scaled(0.5, dim("handleDiameter"));
  const clearance: Quantity = dim("strapClearance");
  const high: Quantity = scaled(0.95, dim("height"));
  const behind: Quantity = scaled(-1, sum(clearance, radius));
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
        { id: "leftShoulderLoop" as const, x: scaled(-0.25, dim("width")) },
        { id: "rightShoulderLoop" as const, x: scaled(0.25, dim("width")) },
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
      ...[
        { id: "leftStrapOpening" as const, x: scaled(-0.25, dim("width")), up: 1 },
        { id: "rightStrapOpening" as const, x: scaled(0.25, dim("width")), up: -1 },
      ].map(
        (
          opening,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<AutoMovieArchetypeBag.Affordance>,
          Dimension
        > => ({
          id: opening.id,
          kind: "aperture",
          at: {
            part: "body",
            align: { y: "min", z: "min" },
            offset: {
              x: opening.x,
              y: scaled(0.55, dim("height")),
              z: scaled(-0.5, clearance),
            },
            axes: "model",
            facing: {
              out: { x: 0, y: 0, z: -1 },
              along: { x: 0, y: opening.up, z: 0 },
            },
          },
          // The joins at the strap's two ends each take a quarter of a webbing.
          width: difference(scaled(0.8, dim("height")), radius),
          height: clearance,
        }),
      ),
    ],
  };
}

function join(...fittings: readonly IBagFittings[]): IBagFittings {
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
): IBagFittings {
  const top: Quantity = sum(dim("height"), rise);
  const half: Quantity = scaled(0.5, span);
  return {
    parts: [
      {
        id,
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: scaled(-1, half), y: top } },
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
            radius: scaled(0.5, radius),
            from: {
              part: null,
              offset: { x: scaled(side.out, half), y: dim("height") },
            },
            to: {
              part: null,
              offset: { x: scaled(side.out, half), y: top },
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

/**
 * An open tote's four walls on its bottom, its opening and its inside.
 *
 * Walls of a measured cloth are limp between the bottom they are sewn to and
 * the webbing they hang from.
 */
function declareToteWalls(
  sheet: AutoMovieArchetypeBag.IToteParams["sheet"],
): IBagFittings {
  const walls = [
    { id: "wall-front", edge: { z: "max" } },
    { id: "wall-back", edge: { z: "min" } },
    { id: "wall-left", edge: { x: "max" } },
    { id: "wall-right", edge: { x: "min" } },
  ] as const;
  const tall: Quantity = difference(dim("height"), BAG_WALL);
  const span: Quantity = difference(dim("width"), 2 * BAG_WALL);
  const reach: Quantity = difference(dim("depth"), 2 * BAG_WALL);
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
        ...sheetOf(sheet, "y", ["handle", "strap", "inside"]),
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
 * left is `-X`. Straps given a clearance stand that far off the back panel on a
 * join at each end; straps without one lie flat on it.
 */
function declareShoulderStraps(
  radius: Quantity,
  clearance: Quantity | undefined,
): IBagFittings {
  const straps = [
    { id: "strap-left", site: "leftStrap", x: scaled(-0.25, dim("width")) },
    { id: "strap-right", site: "rightStrap", x: scaled(0.25, dim("width")) },
  ] as const;
  const low: Quantity = scaled(0.15, dim("height"));
  const high: Quantity = scaled(0.95, dim("height"));
  const behind: Quantity = scaled(
    -1,
    clearance === undefined ? radius : sum(clearance, radius),
  );
  const back = { part: "body", align: { y: "min", z: "min" } } as const;
  const ends = [
    { id: "low", y: low },
    { id: "high", y: high },
  ] as const;
  return {
    parts: straps.flatMap(
      (
        strap,
      ): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelElement,
        Dimension
      >[] => [
        {
          id: strap.id,
          shape: {
            type: "strut",
            radius,
            from: { ...back, offset: { x: strap.x, y: low, z: behind } },
            to: { ...back, offset: { x: strap.x, y: high, z: behind } },
          },
          color: WEBBING,
        },
        ...(clearance === undefined ? [] : ends).map(
          (
            end,
          ): IAutoMovieModelDeclaration.INode<
            IAutoMovieModelElement,
            Dimension
          > => ({
            id: `${strap.id}-join-${end.id}`,
            shape: {
              type: "strut",
              radius: scaled(0.5, radius),
              from: { ...back, offset: { x: strap.x, y: end.y } },
              to: { ...back, offset: { x: strap.x, y: end.y, z: behind } },
            },
            color: WEBBING,
          }),
        ),
      ],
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
        length: scaled(0.8, dim("height")),
      }),
    ),
  };
}

/** A suitcase's pull bar on two posts that slide up out of its back. */
function declarePull(radius: Quantity): IBagFittings {
  const back = { part: "body", align: { y: "max", z: "min" } } as const;
  const travel: Quantity = difference(
    dim("pullHeight"),
    sum(dim("height"), PULL_RISE),
  );
  const offset = { y: PULL_RISE, z: PULL_INSET };
  const half: Quantity = scaled(0.2, dim("width"));
  const foot: Quantity = difference(PULL_RISE, travel);
  return {
    parts: [
      {
        id: "pull",
        shape: {
          type: "strut",
          radius,
          from: { ...back, offset: { ...offset, x: scaled(-1, half) } },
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
                x: scaled(side.out, half),
                y: foot,
                z: PULL_INSET,
              },
            },
            to: {
              ...back,
              offset: { ...offset, x: scaled(side.out, half) },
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
        length: scaled(0.4, dim("width")),
      },
    ],
  };
}
