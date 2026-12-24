import type {
  AutoMovieAcousticMaterial,
  IAutoMovieModelChoice,
  IAutoMovieModelConnection,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelLimit,
  IAutoMovieModelLine,
  IAutoMovieModelOption,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { BAG_BANDS } from "../handheld-accessories/BAG_BANDS";
import { cordOf } from "../yielding-parts/cordOf";
import { sheetOf } from "../yielding-parts/sheetOf";
import { BAG_BUILDS } from "./BAG_BUILDS";
import { BAG_HANDLE } from "./BAG_HANDLE";
import { BAG_MODELS } from "./BAG_MODELS";
import { BAG_PULLS } from "./BAG_PULLS";
import { BAG_UNITS } from "./BAG_UNITS";
import type { IBagFittings } from "./IBagFittings";
import { declareBagShell } from "./declareBagShell";
import { declareBagWheels } from "./declareBagWheels";
import { declareBagZip } from "./declareBagZip";
import { declareTotePocket } from "./declareTotePocket";

type Dimension = AutoMovieArchetypeBag.Dimension;
type Quantity = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const SIDES = [
  { id: "left", out: 1 },
  { id: "right", out: -1 },
] as const;

/** What each kind of bag sounds like. */
const ACOUSTICS: Readonly<
  Record<AutoMovieArchetypeBag.Kind, AutoMovieAcousticMaterial>
> = {
  tote: "soft",
  backpack: "soft",
  suitcase: "plastic",
  briefcase: "soft",
  toolbox: "metal",
  handbag: "soft",
  duffel: "soft",
};

/**
 * Length and clearance of the handle a bag has when its author gives none. A
 * backpack's is a short webbing loop, authored.
 */
const HANDLES: Readonly<
  Record<
    Exclude<AutoMovieArchetypeBag.Kind, "tote">,
    { length: number; clearance?: number }
  >
> = {
  backpack: { length: 0.08, clearance: 0.03 },
  suitcase: BAG_HANDLE,
  briefcase: BAG_HANDLE,
  toolbox: BAG_HANDLE,
  duffel: BAG_HANDLE,
  handbag: { length: BAG_HANDLE.length },
};

const dim = quantity<Dimension>;

/** A bag, case or toolbox with the handles and straps it is carried by. */
export function createBagArchetype(
  params: AutoMovieArchetypeBag.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBag.Affordance, Dimension> {
  const { kind } = params;
  const { zip } = params;
  const build = { ...BAG_BUILDS[kind], ...params.build };
  const shell = kind === "tote" ? undefined : declareBagShell(kind, build);
  const fittings: IBagFittings = join(
    ...(shell === undefined ? [] : [shell]),
    declareFittings(params, build),
    ...(params.kind === "suitcase" && params.hoist === true
      ? [declareBagHoist(build.webbingColor)]
      : []),
    ...(params.kind === "suitcase" && params.wheels !== undefined
      ? [declareBagWheels(build)]
      : []),
    ...(zip === undefined
      ? []
      : [
          shell === undefined
            ? declareTotePocket(build)
            : declareBagZip(build, shell.fast * build.zip.radius),
        ]),
    ...(params.kind === "backpack" && params.wear !== undefined
      ? [declareBagWear()]
      : []),
  );
  // A tote's bottom, on which its load lies.
  const bottom = {
    type: "box",
    width: dim("width"),
    height: build.wall,
    depth: dim("depth"),
  } as const;
  const loaded: boolean = params.load !== undefined;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name: kind,
    draw: drawBag(params, build, seed),
    parts: [
      ...(shell === undefined
        ? [{ id: "body", shape: bottom, color: build.coverColor }]
        : []),
      // What the bag holds fills a closed bag and lies on a tote's bottom.
      ...(loaded
        ? [
            {
              id: "contents",
              shape: shell?.room.shape ?? bottom,
              mass: dim("load"),
              opacity: 0,
            },
          ]
        : []),
      ...fittings.parts,
    ],
    connections: [
      ...(shell === undefined
        ? [
            {
              parent: { part: null },
              child: { part: "body", align: { y: "min" as const } },
            },
          ]
        : []),
      ...(loaded
        ? [
            shell?.room.place ?? {
              parent: { part: "body" },
              child: { part: "contents" },
            },
          ]
        : []),
      ...fittings.connections,
    ],
    joints: fittings.joints,
    sites: touching(fittings.sites),
    ...(shell !== undefined && zip !== undefined
      ? {
          rig: {
            coordinates: [
              {
                // The lid lifts no farther than the zip is open.
                coordinate: { of: "lid" },
                rangeBy: {
                  coordinate: { of: "zipSlide" },
                  rows: [
                    { at: 0, least: 0, most: 0 },
                    {
                      at: scaled(build.zip.reach, dim("width")),
                      least: 0,
                      most: build.opening,
                    },
                  ],
                },
              },
            ],
          },
        }
      : {}),
    physics: {
      mass: loaded ? sum(dim("mass"), dim("load")) : dim("mass"),
      material: "composite",
      acoustic: ACOUSTICS[kind],
    },
  };
}

function drawBag(
  params: AutoMovieArchetypeBag.IParams,
  build: AutoMovieArchetypeBag.IBuild,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.load !== undefined) fixed.load = params.load;
  if (params.grossLimit !== undefined) fixed.grossLimit = params.grossLimit;
  const handle = params.kind === "tote" ? undefined : HANDLES[params.kind];
  const handleLength = params.handleLength ?? handle?.length;
  const handleClearance = params.handleClearance ?? handle?.clearance;
  if (handleLength !== undefined) fixed.handleLength = handleLength;
  if (handleClearance !== undefined) fixed.handleClearance = handleClearance;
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
    const choices: Record<string, IAutoMovieModelChoice<Dimension>> = {};
    const published = BAG_BANDS[kind];
    if (
      models !== undefined ||
      Object.keys(published).length > 0 ||
      params.sizes !== undefined
    )
      choices.sizes = specimenChoice<Dimension>(
        params.sizes,
        published,
        BAG_UNITS,
        undefined,
        models === undefined
          ? undefined
          : {
              choices: {
                model: {
                  value: params.model,
                  options: Object.fromEntries(
                    Object.entries(models).map(([model, figures]) => [
                      model,
                      { figures },
                    ]),
                  ),
                },
              },
              fixes: ["width", "height", "depth"],
            },
      );
    if (models === undefined && params.model !== undefined) {
      choices.model = { value: params.model, options: {} };
    }
    const raised: boolean =
      pulls !== undefined &&
      params.pull === undefined &&
      params.pullHeight !== undefined;
    if (pulls !== undefined && !raised) {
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
      handleDiameter: authoredLimit(
        "m",
        `Author-supplied ${kind} handle diameter`,
      ),
      mass: authoredLimit("kg", `Author-supplied ${kind} empty mass`),
      load: {
        minimum: 0,
        maximum: null,
        unit: "kg",
        source: "A bag holds nothing or something.",
      },
      grossLimit: {
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "kg",
        source: "A gross limit admits some mass.",
      },
    };
    if (kind !== "tote")
      limits.handleLength = authoredLimit("m", `${kind} handle length`);
    if (kind !== "tote" && kind !== "handbag")
      limits.handleClearance = authoredLimit("m", `${kind} handle clearance`);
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
      limits.handleDrop =
        authoredLimit("m", `Author-supplied ${kind} handle drop`);
    }
    if (kind === "tote") {
      limits.strapDrop = authoredLimit("m", "Author-supplied tote strap drop");
    }

    if (raised)
      limits.pullHeight = authoredLimit("m", "Author-supplied pull height");
    if (wheels !== undefined) {
      limits.wheelDiameter =
        authoredLimit("m", "Author-supplied wheel diameter");
      limits.wheelWidth = authoredLimit("m", "Author-supplied wheel width");
    }
    if (wear !== undefined) {
      limits.strapClearance =
        authoredLimit("m", "Author-supplied strap clearance");
    }
    if (zip !== undefined) {
      limits.zipPullLength = authoredLimit("m", "Author-supplied pull length");
    }

    return {
      limits,
      ...(Object.keys(choices).length > 0 ? { choices } : {}),
    };
  };

  return {
    family: "bag",
    units: BAG_UNITS,
    seed,
    fixed,
    constraints: constrainBag(params, build),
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

/** What a bag's walls, a case's wheels, a zip's pull and a gross limit leave. */
function constrainBag(
  params: AutoMovieArchetypeBag.IParams,
  build: AutoMovieArchetypeBag.IBuild,
): IAutoMovieModelConstraint<Dimension>[] {
  const constraints: IAutoMovieModelConstraint<Dimension>[] = [];
  if (params.grossLimit !== undefined)
    constraints.push({
      terms: {
        grossLimit: 1,
        mass: -1,
        ...(params.load === undefined ? {} : { load: -1 }),
      },
      minimum: 0,
      reason: "The packed bag stays within its gross limit.",
    });
  if (params.kind === "tote")
    constraints.push(
      {
        terms: { height: 1 },
        minimum: 2 * build.wall,
        reason: "The tote's walls rise above its bottom.",
      },
      {
        terms: { width: 1 },
        minimum: 4 * build.wall,
        reason: "The tote's side walls stand apart.",
      },
      {
        terms: { depth: 1 },
        minimum: 4 * build.wall,
        reason: "The tote's front and back walls stand apart.",
      },
    );
  else
    constraints.push(
      ...(["width", "height"] as const).map((side) => ({
        terms: { [side]: 1 },
        minimum: 4 * build.wall,
        reason: "The bag's walls stand apart around its hollow.",
      })),
      {
        terms: { depth: build.seam },
        minimum:
          params.kind === "suitcase"
            ? build.pull.inset + 2 * build.pull.post
            : 2 * build.wall,
        reason: "The bag has a hollow behind its seam.",
      },
      {
        terms: { depth: 1 - build.seam },
        minimum: 2 * build.wall,
        reason: "The bag's walls fit before its seam.",
      },
    );
  if (params.kind === "suitcase" && params.wheels !== undefined)
    constraints.push({
      // Each wheel's middle stands one width in from the case's side, and its
      // fork reaches further in.
      terms: { width: 1, wheelWidth: -2 * (1 + build.fork.gap + build.fork.arm) },
      minimum: 0.01,
      reason: "The two wheels stand apart under the case's back.",
    });
  if (params.zip !== undefined)
    constraints.push(
      params.kind === "tote"
        ? {
            terms: { height: build.pocket.height, zipPullLength: -1 },
            minimum: 0,
            reason: "The pull tab hangs on the pocket.",
          }
        : {
            terms: { depth: 1 - build.seam, zipPullLength: -1 },
            minimum: 0,
            reason: "The pull tab lies on the bag's top.",
          },
    );
  return constraints;
}

function declareFittings(
  params: AutoMovieArchetypeBag.IParams,
  build: AutoMovieArchetypeBag.IBuild,
): IBagFittings {
  const bar: Quantity = scaled(0.5, dim("handleDiameter"));
  const { matter } = params;
  const grip: IBagFittings = declareCarry(
    "handle",
    sum(dim("handleClearance"), bar),
    dim("handleLength"),
    bar,
    build.webbingColor,
    matter,
  );
  switch (params.kind) {
    case "tote":
      return join(
        declareToteWalls(params.sheet, build),
        declareCarry(
          "handle",
          dim("handleDrop"),
          scaled(build.loops.handle, dim("width")),
          bar,
          build.webbingColor,
          matter,
        ),
        declareCarry(
          "strap",
          dim("strapDrop"),
          scaled(build.loops.strap, dim("width")),
          bar,
          build.webbingColor,
          matter,
        ),
      );
    case "backpack":
      return join(
        declareCarry(
          "handle",
          dim("handleClearance"),
          dim("handleLength"),
          bar,
          build.webbingColor,
          matter,
        ),
        declareShoulderStraps(
          build,
          bar,
          params.wear === undefined ? undefined : dim("strapClearance"),
          matter,
        ),
      );
    case "handbag":
      return declareCarry(
        "handle",
        difference(dim("handleDrop"), bar),
        dim("handleLength"),
        bar,
        build.webbingColor,
        matter,
      );
    case "suitcase":
      return join(grip, declarePull(build, bar));
    case "briefcase":
    case "duffel":
    case "toolbox":
      return grip;
  }
}

/**
 * A suitcase's second handle, a bar standing off the left (`+X`) face, by which
 * and the top one two hands hoist it.
 */
function declareBagHoist(webbing: string): IBagFittings {
  const radius: Quantity = scaled(0.5, dim("handleDiameter"));
  const stand: Quantity = sum(
    scaled(0.5, dim("width")),
    sum(dim("handleClearance"), radius),
  );
  const half: Quantity = scaled(0.5, dim("handleLength"));
  const low: Quantity = difference(scaled(0.5, dim("height")), half);
  const high: Quantity = sum(scaled(0.5, dim("height")), half);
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
        color: webbing,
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
          color: webbing,
        }),
      ),
    ],
    connections: [],
    joints: [],
    sites: [
      {
        id: "sideHandle",
        symmetry: "round",
        at: {
          part: "side-handle",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: dim("handleDiameter"),
        length: dim("handleLength"),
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
  // The joins at a strap's two ends, whose facing sides bound the opening.
  const join = (
    strap: "strap-left" | "strap-right",
    end: "low" | "high",
    inward: 1 | -1,
  ) =>
    ({
      part: `${strap}-join-${end}`,
      axes: "model",
      offset: { y: scaled(0.5 * inward, radius) },
    }) as const;
  return {
    parts: [],
    connections: [],
    joints: [],
    sites: [
      {
        id: "wear",
        at: {
          part: "back",
          align: { z: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: -1, y: 0, z: 0 } },
        },
        width: dim("width"),
        depth: dim("height"),
      },
      ...[
        { id: "leftShoulderLoop" as const, strap: "strap-left" },
        { id: "rightShoulderLoop" as const, strap: "strap-right" },
      ].map(
        (
          loop,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<AutoMovieArchetypeBag.Affordance>,
          Dimension
        > => ({
          id: loop.id,
          symmetry: "none",
          at: {
            part: loop.strap,
            align: { y: "max" },
            axes: "model",
            facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
          },
          aperture: dim("handleDiameter"),
        }),
      ),
      ...([
        { id: "leftStrapOpening", strap: "strap-left", up: 1 },
        { id: "rightStrapOpening", strap: "strap-right", up: -1 },
      ] as const).map(
        (
          opening,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<AutoMovieArchetypeBag.Affordance>,
          Dimension
        > => ({
          id: opening.id,
          at: {
            // Midway between the strap and the panel.
            part: opening.strap,
            axes: "model",
            offset: { z: sum(radius, scaled(0.5, clearance)) },
            facing: {
              out: { x: 0, y: 0, z: -1 },
              along: { x: 0, y: opening.up, z: 0 },
            },
          },
          width: {
            between: [
              join(opening.strap, "low", 1),
              join(opening.strap, "high", -1),
            ],
          },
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

/**
 * A loop over the top, `rise` above it, fast at its two feet. With its `matter` it is
 * limp and falls when it is let go.
 */
function declareCarry(
  id: "handle" | "strap",
  rise: Quantity,
  span: Quantity,
  radius: Quantity,
  webbing: string,
  matter: IAutoMovieModelLine.IMatter | undefined,
): IBagFittings {
  const top: Quantity = sum(dim("height"), rise);
  const half: Quantity = scaled(0.5, span);
  const foot = (out: number, y: Quantity) => ({ x: scaled(out, half), y, z: 0 });
  return {
    parts: [
      {
        id,
        shape: {
          type: "path",
          radius,
          round: true,
          points: [
            foot(1, dim("height")),
            foot(1, top),
            foot(-1, top),
            foot(-1, dim("height")),
          ],
        },
        color: webbing,
        ...cordOf(matter, SIDES.map((side) => `${id}-${side.id}`)),
      },
    ],
    connections: [],
    joints: [],
    sites: [
      {
        id,
        symmetry: "round",
        at: {
          part: id,
          offset: { y: top },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: id === "strap" ? "hook" : "power",
        aperture: dim("handleDiameter"),
        length: span,
      },
      ...SIDES.map(
        (
          side,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<AutoMovieArchetypeBag.Affordance>,
          Dimension
        > => ({
          id: `${id}-${side.id}`,
          at: { part: null, offset: foot(side.out, dim("height")) },
        }),
      ),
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
  { wall, coverColor }: AutoMovieArchetypeBag.IBuild,
): IBagFittings {
  const walls = [
    { id: "wall-front", edge: { z: "max" } },
    { id: "wall-back", edge: { z: "min" } },
    { id: "wall-left", edge: { x: "max" } },
    { id: "wall-right", edge: { x: "min" } },
  ] as const;
  const tall: Quantity = difference(dim("height"), wall);
  const span: Quantity = difference(dim("width"), 2 * wall);
  const reach: Quantity = difference(dim("depth"), 2 * wall);
  return {
    parts: walls.map(
      (
        side,
      ): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelElement,
        Dimension
      > => ({
        id: side.id,
        shape: {
          type: "box",
          width: "z" in side.edge ? dim("width") : wall,
          height: tall,
          depth: "z" in side.edge ? wall : reach,
        },
        color: coverColor,
        ...sheetOf(sheet, "y", [
          "handle-left",
          "handle-right",
          "strap-left",
          "strap-right",
          "inside",
        ]),
      }),
    ),
    connections: walls.map(
      (
        side,
      ): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelConnection,
        Dimension
      > => ({
        parent: { part: "body", align: { ...side.edge, y: "max" } },
        child: { part: side.id, align: { ...side.edge, y: "min" } },
      }),
    ),
    joints: [],
    sites: [
      {
        id: "mouth",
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
 *
 * With its `matter` each strap is limp between its two ends and lies on the shoulder.
 */
function declareShoulderStraps(
  { straps: shares, webbingColor: webbing }: AutoMovieArchetypeBag.IBuild,
  radius: Quantity,
  clearance: Quantity | undefined,
  matter: IAutoMovieModelLine.IMatter | undefined,
): IBagFittings {
  const straps = [
    {
      id: "strap-left",
      site: "leftStrap",
      x: scaled(-shares.apart / 2, dim("width")),
    },
    {
      id: "strap-right",
      site: "rightStrap",
      x: scaled(shares.apart / 2, dim("width")),
    },
  ] as const;
  const low: Quantity = scaled(shares.low, dim("height"));
  const high: Quantity = scaled(shares.high, dim("height"));
  const face: Quantity = scaled(-0.5, dim("depth"));
  const behind: Quantity = difference(
    face,
    clearance === undefined ? radius : sum(clearance, radius),
  );
  const back = { part: null } as const;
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
          color: webbing,
          ...cordOf(matter, [`${strap.site}Low`, `${strap.site}High`]),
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
              from: { ...back, offset: { x: strap.x, y: end.y, z: face } },
              to: { ...back, offset: { x: strap.x, y: end.y, z: behind } },
            },
            color: webbing,
          }),
        ),
      ],
    ),
    connections: [],
    joints: [],
    sites: straps.flatMap(
      (
        strap,
      ): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelSite<AutoMovieArchetypeBag.Affordance>,
        Dimension
      >[] => [
        ...([
          { id: `${strap.site}Low`, y: low },
          { id: `${strap.site}High`, y: high },
        ] as const).map((end) => ({
          id: end.id,
          at: {
            ...back,
            offset: { x: strap.x, y: end.y, z: behind },
            facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
          },
        })),
        {
        id: strap.site,
        symmetry: "none",
        at: {
          part: strap.id,
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "hook",
        aperture: dim("handleDiameter"),
        length: scaled(shares.high - shares.low, dim("height")),
      }],
    ),
  };
}

/** A suitcase's pull bar on two posts that slide up out of its back. */
function declarePull(
  { pull, trimColor, metalColor }: AutoMovieArchetypeBag.IBuild,
  radius: Quantity,
): IBagFittings {
  const back = { part: null } as const;
  const top: Quantity = sum(dim("height"), pull.rise);
  const travel: Quantity = difference(dim("pullHeight"), top);
  const z: Quantity = sum(scaled(-0.5, dim("depth")), pull.inset);
  const offset = { y: top, z };
  const half: Quantity = scaled(pull.reach / 2, dim("width"));
  const foot: Quantity = difference(top, travel);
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
        color: trimColor,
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
            radius: pull.post,
            from: {
              ...back,
              offset: {
                x: scaled(side.out, half),
                y: foot,
                z,
              },
            },
            to: {
              ...back,
              offset: { ...offset, x: scaled(side.out, half) },
            },
          },
          color: metalColor,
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
        rides: null,
        carries: ["pull", "pull-post-left", "pull-post-right"],
      },
    ],
    sites: [
      {
        id: "pull",
        symmetry: "none",
        at: {
          part: "pull",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power",
        aperture: dim("handleDiameter"),
        length: scaled(pull.reach, dim("width")),
      },
    ],
  };
}
