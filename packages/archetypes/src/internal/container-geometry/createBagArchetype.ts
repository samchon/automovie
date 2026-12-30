import type {
  IAutoMovieModelChoice,
  IAutoMovieModelConnection,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelLimit,
  IAutoMovieModelLine,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { smaller } from "../authored-measures/smaller";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { BAG_BANDS } from "../handheld-accessories/BAG_BANDS";
import { cordOf } from "../yielding-parts/cordOf";
import { sheetOf } from "../yielding-parts/sheetOf";
import { BAG_BUILDS } from "./BAG_BUILDS";
import { BAG_COLORS } from "./BAG_COLORS";
import { BAG_FORMS } from "./BAG_FORMS";
import { BAG_HANDLE } from "./BAG_HANDLE";
import { BAG_MODELS } from "./BAG_MODELS";
import { BAG_PULLS } from "./BAG_PULLS";
import { BAG_UNITS } from "./BAG_UNITS";
import type { IBagFittings } from "./IBagFittings";
import type { IBagMade } from "./IBagMade";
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

/** What an author may add to a bag that has the part it stands on. */
interface IExtras {
  hoist?: boolean;
  wheels?: AutoMovieArchetypeBag.IWheels;
  wear?: AutoMovieArchetypeBag.IWear;
  zip?: AutoMovieArchetypeBag.IZip;
  sheet?: AutoMovieArchetypeBag.IToteParams["sheet"];
}

/**
 * Length and clearance of the handle a named bag has when its author gives
 * none. A backpack's is a short webbing loop, an estimate. A handle without a
 * length takes its share of the width.
 */
const HANDLES: Readonly<
  Record<
    AutoMovieArchetypeBag.Kind,
    { length?: number; clearance?: number }
  >
> = {
  tote: {},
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
  const form = params.form ?? BAG_FORMS[params.kind];
  const extras: IExtras = params;
  const { zip } = extras;
  const build: IBagMade = {
    ...(params.form === undefined
      ? { ...BAG_BUILDS[params.kind], ...params.build }
      : params.build),
    colors: { ...BAG_COLORS[params.kind ?? "tote"], ...params.colors },
  };
  const shell = declareBagShell(form, build);
  const fittings: IBagFittings = join(
    ...(shell === undefined ? [] : [shell]),
    declareFittings(form, extras, params.matter, build),
    ...(extras.hoist === true ? [declareBagHoist(build)] : []),
    ...(extras.wheels === undefined ? [] : [declareBagWheels(build)]),
    ...(zip === undefined
      ? []
      : [
          shell === undefined
            ? declareTotePocket(build)
            : declareBagZip(build, scaled<never>(shell.fast, build.zip.radius)),
        ]),
    ...(form.backStraps && extras.wear !== undefined
      ? [declareBagWear(build)]
      : []),
  );
  // An open bag's bottom, on which its load lies.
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
    id: params.id ?? params.kind ?? "bag",
    name: form.name,
    draw: drawBag(params, form, extras, build, seed),
    parts: [
      ...(shell === undefined
        ? [{ id: "body", shape: bottom, color: build.colors.cover }]
        : []),
      // What the bag holds fills a closed bag and lies on an open one's bottom.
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
    fits: fittings.fits,
    sites: touching(fittings.sites),
    rig: {
      symmetries: sidesAlike(fittings.pairs ?? []),
      ...(shell !== undefined && zip !== undefined
        ? {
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
          }
        : {}),
    },
    physics: {
      mass: loaded ? sum(dim("mass"), dim("load")) : dim("mass"),
      material: "composite",
      acoustic: form.acoustic,
    },
  };
}

function drawBag(
  params: AutoMovieArchetypeBag.IParams,
  form: AutoMovieArchetypeBag.IForm,
  extras: IExtras,
  build: IBagMade,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const { wear, wheels, zip } = extras;
  const { kind } = params;
  const handle = kind === undefined ? {} : HANDLES[kind];
  const fixed: Partial<Record<Dimension, number | undefined>> = {
    width: params.width,
    height: params.height,
    depth: params.depth,
    handleDiameter: params.handleDiameter,
    handleLength: params.handleLength ?? handle.length,
    handleClearance: params.handleClearance ?? handle.clearance,
    handleDrop: params.handleDrop,
    strapDrop: params.strapDrop,
    pullHeight: params.pullHeight,
    mass: params.mass,
    load: params.load,
    grossLimit: params.grossLimit,
    wheelDiameter: wheels?.diameter,
    wheelWidth: wheels?.width,
    strapClearance: wear?.strapClearance,
    zipPullLength: zip?.pullLength,
  };
  const looped: boolean = fixed.handleLength === undefined;
  const allModels: typeof AutoMovieArchetypeBag.MODELS = BAG_MODELS;
  const allPulls: typeof AutoMovieArchetypeBag.PULLS = BAG_PULLS;
  const models = kind === undefined ? undefined : allModels[kind];
  const pulls =
    kind === undefined || !form.telescope ? undefined : allPulls[kind];
  const published = kind === undefined ? {} : BAG_BANDS[kind];
  const cited: boolean =
    models !== undefined || Object.keys(published).length > 0;
  const raised: boolean =
    pulls === undefined ||
    (params.pull === undefined && params.pullHeight !== undefined);

  const own: readonly Dimension[] = [
    "width",
    "height",
    "depth",
    "handleDiameter",
    "handleLength",
    form.handle === "drop" ? "handleDrop" : "handleClearance",
    "mass",
    "load",
    "grossLimit",
    ...(form.shoulderStrap ? (["strapDrop"] as const) : []),
    ...(form.backStraps && wear !== undefined
      ? (["strapClearance"] as const)
      : []),
    ...(form.telescope ? (["pullHeight"] as const) : []),
    ...(wheels === undefined
      ? []
      : (["wheelDiameter", "wheelWidth"] as const)),
    ...(zip === undefined ? [] : (["zipPullLength"] as const)),
  ];
  // What a bag may hold is bounded below by nothing, its published sizes by
  // their source, a loop by its law and a pull by the heights read.
  const free = (id: Dimension): boolean =>
    id !== "load" &&
    id !== "grossLimit" &&
    !(id === "handleLength" && looped) &&
    !(id === "pullHeight" && !raised) &&
    !(cited && (id === "width" || id === "height" || id === "depth"));
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    ...authoredLimits<Dimension>(
      BAG_UNITS,
      Object.fromEntries(
        own
          .filter(free)
          .map((id) => [id, `The ${form.name} has a stated ${id}.`]),
      ),
    ),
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

  const choices: Record<string, IAutoMovieModelChoice<Dimension>> = {
    parts: foreignSizes<Dimension>(BAG_UNITS, own),
  };
  if (cited || params.sizes !== undefined)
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
  if (models === undefined && params.model !== undefined)
    choices.model = { value: params.model, options: {} };
  if (pulls !== undefined && !raised)
    choices.pull = {
      value: params.pull,
      options: Object.fromEntries(
        Object.entries(pulls).map(([pull, figures]) => [pull, { figures }]),
      ),
    };
  else if (params.pull !== undefined)
    choices.pull = { value: params.pull, options: {} };

  return {
    family: "bag",
    units: BAG_UNITS,
    seed,
    fixed,
    ...(looped
      ? {
          laws: {
            handleLength: scaled<Dimension>(build.loops.handle, {
              dimension: "width",
            }),
          },
        }
      : {}),
    limits,
    constraints: constrainBag(params, form, extras, build),
    choices,
  };
}

/** What a bag's walls, a case's wheels, a zip's pull and a gross limit leave. */
function constrainBag(
  params: AutoMovieArchetypeBag.IParams,
  form: AutoMovieArchetypeBag.IForm,
  extras: IExtras,
  build: IBagMade,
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
  if (form.opening === "open")
    constraints.push(
      {
        terms: { height: 1 },
        minimum: scaled<never>(2, build.wall),
        reason: "The bag's walls rise above its bottom.",
      },
      {
        terms: { width: 1 },
        minimum: scaled<never>(4, build.wall),
        reason: "The bag's side walls stand apart.",
      },
      {
        terms: { depth: 1 },
        minimum: scaled<never>(4, build.wall),
        reason: "The bag's front and back walls stand apart.",
      },
    );
  else
    constraints.push(
      ...(["width", "height"] as const).map((side) => ({
        terms: { [side]: 1 },
        minimum: scaled<never>(4, build.wall),
        reason: "The bag's walls stand apart around its hollow.",
      })),
      {
        terms: { depth: build.seam },
        minimum:
          form.telescope
            ? sum<never>(build.pull.inset, scaled<never>(2, build.pull.post))
            : scaled<never>(2, build.wall),
        reason: "The bag has a hollow behind its seam.",
      },
      {
        terms: { depth: difference<never>(1, build.seam) },
        minimum: scaled<never>(2, build.wall),
        reason: "The bag's walls fit before its seam.",
      },
    );
  if (extras.wheels !== undefined)
    constraints.push({
      // Each wheel's middle stands one width in from the case's side, and its
      // fork reaches further in.
      terms: { width: 1, wheelWidth: scaled<never>(-2, sum<never>(1, sum<never>(build.fork.gap, build.fork.arm))) },
      minimum: 0,
      reason: "The two wheels stand apart under the case's back.",
    });
  if (extras.zip !== undefined)
    constraints.push(
      form.opening === "open"
        ? {
            terms: { height: build.pocket.height, zipPullLength: -1 },
            minimum: 0,
            reason: "The pull tab hangs on the pocket.",
          }
        : {
            terms: { depth: difference<never>(1, build.seam), zipPullLength: -1 },
            minimum: 0,
            reason: "The pull tab lies on the bag's top.",
          },
    );
  return constraints;
}

/** What each part of the form puts on the bag's body. */
function declareFittings(
  form: AutoMovieArchetypeBag.IForm,
  extras: IExtras,
  matter: IAutoMovieModelLine.IMatter | undefined,
  build: IBagMade,
): IBagFittings {
  const bar: Quantity = scaled(0.5, dim("handleDiameter"));
  // A top lid carries what stands on it.
  const rides = form.opening === "top" ? "lid" : null;
  const on: readonly string[] =
    form.opening === "front"
      ? ["body", "lid"]
      : form.opening === "top"
        ? ["lid"]
        : [];
  return join(
    ...(form.opening === "open"
      ? [declareOpenWalls(extras.sheet, form.shoulderStrap, build)]
      : []),
    declareCarry(
      "handle",
      form.handle === "drop"
        ? difference(dim("handleDrop"), bar)
        : sum(dim("handleClearance"), bar),
      dim("handleLength"),
      bar,
      build.colors.webbing,
      matter,
      rides,
      on,
    ),
    ...(form.shoulderStrap
      ? [
          declareCarry(
            "strap",
            difference(dim("strapDrop"), bar),
            scaled(build.loops.strap, dim("width")),
            bar,
            build.colors.webbing,
            matter,
            rides,
            on,
          ),
        ]
      : []),
    ...(form.backStraps
      ? [
          declareShoulderStraps(
            build,
            bar,
            extras.wear === undefined ? undefined : dim("strapClearance"),
            matter,
          ),
        ]
      : []),
    ...(form.telescope ? [declarePull(build, bar)] : []),
  );
}

/**
 * A second handle, a bar standing off the left (`+X`) face, by which
 * and the top one two hands hoist it.
 */
function declareBagHoist({
  loops,
  colors: { webbing },
}: IBagMade): IBagFittings {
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
            radius: scaled(loops.post, radius),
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
    fits: [
      {
        parts: ["side-handle", "side-handle-riser-low", "side-handle-riser-high"],
        depth: radius,
      },
    ],
    sites: [
      {
        id: "supportGrip",
        symmetry: "round",
        at: {
          part: "side-handle",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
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
function declareBagWear({ loops }: IBagMade): IBagFittings {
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
      offset: { y: scaled(scaled<never>(loops.post, inward), radius) },
    }) as const;
  return {
    parts: [],
    connections: [],
    joints: [],
    sites: [
      {
        id: "wear",
        at: {
          part: null,
          offset: {
            y: scaled(0.5, dim("height")),
            z: scaled(-0.5, dim("depth")),
          },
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
        { id: "leftStrapMouth", strap: "strap-left", up: 1 },
        { id: "rightStrapMouth", strap: "strap-right", up: -1 },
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
    pairs: [
      ["leftShoulderLoop", "rightShoulderLoop"],
      ["leftStrapMouth", "rightStrapMouth"],
    ],
  };
}

function join(...fittings: readonly IBagFittings[]): IBagFittings {
  return {
    parts: fittings.flatMap((each) => each.parts),
    connections: fittings.flatMap((each) => each.connections),
    joints: fittings.flatMap((each) => each.joints),
    fits: fittings.flatMap((each) => each.fits ?? []),
    sites: fittings.flatMap((each) => each.sites),
    pairs: fittings.flatMap((each) => each.pairs ?? []),
  };
}

/** The hold of each loop over the top and its two feet. */
const CARRIES = {
  handle: {
    site: "grip",
    feet: [
      { id: "leftHandleFoot", out: 1 },
      { id: "rightHandleFoot", out: -1 },
    ],
  },
  strap: {
    site: "strapGrip",
    feet: [
      { id: "leftStrapFoot", out: 1 },
      { id: "rightStrapFoot", out: -1 },
    ],
  },
} as const;

/**
 * A loop over the top, its middle `rise` above it, fast at its two feet, which
 * ride on the lid they stand on. With its `matter` it is limp and falls when it
 * is let go.
 */
function declareCarry(
  id: "handle" | "strap",
  rise: Quantity,
  span: Quantity,
  radius: Quantity,
  webbing: string,
  matter: IAutoMovieModelLine.IMatter | undefined,
  rides: "lid" | null,
  on: readonly string[],
): IBagFittings {
  const { site, feet } = CARRIES[id];
  const top: Quantity = sum(dim("height"), rise);
  const half: Quantity = scaled(0.5, span);
  const foot = (out: number, y: Quantity) => ({
    x: scaled(out, half),
    y,
    z: 0,
  });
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
        ...cordOf(matter, feet.map((foot) => foot.id)),
      },
    ],
    connections: [],
    joints: [],
    fits: on.length === 0 ? [] : [{ parts: [id, ...on], depth: radius }],
    sites: [
      {
        id: site,
        symmetry: "round",
        at: {
          part: id,
          offset: { y: top },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: dim("handleDiameter"),
        length: span,
      },
      ...feet.map(
        (
          end,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<AutoMovieArchetypeBag.Affordance>,
          Dimension
        > => ({
          id: end.id,
          at: { part: null, offset: foot(end.out, dim("height")) },
          rides,
        }),
      ),
    ],
    pairs: [[feet[0].id, feet[1].id]],
  };
}

/**
 * An open bag's four walls on its bottom, its opening and its inside.
 *
 * Walls of a measured cloth are limp between the bottom they are sewn to and
 * the webbing they hang from.
 */
function declareOpenWalls(
  sheet: AutoMovieArchetypeBag.IToteParams["sheet"],
  strapped: boolean,
  { wall, colors }: IBagMade,
): IBagFittings {
  const walls = [
    { id: "wall-front", edge: { z: "max" } },
    { id: "wall-back", edge: { z: "min" } },
    { id: "wall-left", edge: { x: "max" } },
    { id: "wall-right", edge: { x: "min" } },
  ] as const;
  const tall: Quantity = difference(dim("height"), wall);
  const span: Quantity = difference(dim("width"), scaled<never>(2, wall));
  const reach: Quantity = difference(dim("depth"), scaled<never>(2, wall));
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
        color: colors.cover,
        ...sheetOf(sheet, "y", [
          ...CARRIES.handle.feet.map(({ id }) => id),
          ...(strapped ? CARRIES.strap.feet.map(({ id }) => id) : []),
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
  { straps: shares, loops, colors: { webbing } }: IBagMade,
  radius: Quantity,
  clearance: Quantity | undefined,
  matter: IAutoMovieModelLine.IMatter | undefined,
): IBagFittings {
  const straps = [
    {
      id: "strap-left",
      site: "leftStrap",
      x: scaled(scaled<never>(0.5, scaled<never>(-1, shares.apart)), dim("width")),
    },
    {
      id: "strap-right",
      site: "rightStrap",
      x: scaled(scaled<never>(0.5, shares.apart), dim("width")),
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
              radius: scaled(loops.post, radius),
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
    fits:
      clearance === undefined
        ? []
        : straps.map((strap) => ({
            parts: [strap.id, `${strap.id}-join-low`, `${strap.id}-join-high`],
            depth: radius,
          })),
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
        id: `${strap.site}Grip`,
        symmetry: "none",
        at: {
          part: strap.id,
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: dim("handleDiameter"),
        length: scaled(difference<never>(shares.high, shares.low), dim("height")),
      }],
    ),
    pairs: [
      ["leftStrapGrip", "rightStrapGrip"],
      ["leftStrapLow", "rightStrapLow"],
      ["leftStrapHigh", "rightStrapHigh"],
    ],
  };
}

/** A pull bar on two posts that slide up out of the back. */
function declarePull(
  { pull, wall, colors }: IBagMade,
  radius: Quantity,
): IBagFittings {
  const back = { part: null } as const;
  const top: Quantity = sum(dim("height"), pull.rise);
  const travel: Quantity = difference(dim("pullHeight"), top);
  const z: Quantity = sum(scaled(-0.5, dim("depth")), pull.inset);
  const offset = { y: top, z };
  const half: Quantity = scaled(scaled<never>(0.5, pull.reach), dim("width"));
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
        color: colors.trim,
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
          color: colors.metal,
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
    fits: [
      {
        parts: ["pull", "pull-post-left", "pull-post-right"],
        depth: { operator: "max", left: radius, right: pull.post },
      },
      {
        parts: ["body", "pull-post-left", "pull-post-right"],
        depth: smaller(pull.post, wall),
      },
    ],
    sites: [
      {
        id: "pullGrip",
        symmetry: "none",
        at: {
          part: "pull",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: dim("handleDiameter"),
        length: scaled(pull.reach, dim("width")),
      },
    ],
  };
}
